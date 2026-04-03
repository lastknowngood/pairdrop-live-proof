import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright';
import { startLocalPairDropServer } from './server-fixture.mjs';

const proofBytes = Uint8Array.from([0, 1, 2, 3, 7, 11, 19, 23, 42, 99, 128, 200, 255]);
const proofText = 'pairdrop-live-proof hello';

function parseArg(name) {
  const index = process.argv.indexOf(name);
  if (index === -1) {
    return null;
  }

  return process.argv[index + 1] ?? null;
}

async function installProofHooks(page) {
  await page.waitForFunction(() => typeof Events !== 'undefined' && typeof pairDrop !== 'undefined', null, { timeout: 30000 });
  await page.evaluate(() => {
    if (window.__pairdropProofHooksInstalled) {
      return;
    }

    window.__pairdropProofHooksInstalled = true;
    window.__pairdropProof ||= {
      texts: [],
      files: [],
      rtc: [],
      fallbackBannerSeen: false
    };

    Events.on('text-received', (event) => {
      window.__pairdropProof.texts.push(event.detail.text);
    });

    Events.on('files-received', async (event) => {
      const files = await Promise.all(event.detail.files.map(async (file) => ({
        name: file.name,
        type: file.type,
        size: file.size,
        bytes: Array.from(new Uint8Array(await file.arrayBuffer()))
      })));
      window.__pairdropProof.files.push(files);
    });
  });
}

async function prepareProofPage(page) {
  await page.addInitScript(() => {
    window.__pairdropProof = {
      texts: [],
      files: [],
      rtc: [],
      fallbackBannerSeen: false
    };

    const trackChannel = (channel, origin) => {
      const entry = { type: 'channel', origin, label: channel.label, state: channel.readyState };
      window.__pairdropProof.rtc.push(entry);
      channel.addEventListener('open', () => {
        window.__pairdropProof.rtc.push({ type: 'channel-open', origin, label: channel.label, state: channel.readyState });
      });
      channel.addEventListener('close', () => {
        window.__pairdropProof.rtc.push({ type: 'channel-close', origin, label: channel.label, state: channel.readyState });
      });
    };

    if (window.RTCPeerConnection && !window.__pairdropProofRtcPatched) {
      window.__pairdropProofRtcPatched = true;
      const OriginalRTC = window.RTCPeerConnection;
      window.RTCPeerConnection = class PairDropProofRTC extends OriginalRTC {
        constructor(...args) {
          super(...args);
          window.__pairdropProof.rtc.push({ type: 'connection-created' });
          this.addEventListener('connectionstatechange', () => {
            window.__pairdropProof.rtc.push({ type: 'connection-state', state: this.connectionState });
          });
          this.addEventListener('datachannel', (event) => {
            trackChannel(event.channel, 'incoming');
          });
        }

        createDataChannel(...args) {
          const channel = super.createDataChannel(...args);
          trackChannel(channel, 'outgoing');
          return channel;
        }
      };
    }
  });
}

async function getSinglePeerId(page) {
  await page.waitForFunction(() => document.querySelectorAll('x-peer').length === 1, null, { timeout: 30000 });
  return await page.evaluate(() => document.querySelector('x-peer').id);
}

async function waitForDataChannelEvidence(page) {
  await page.waitForFunction(() => {
    const proof = window.__pairdropProof;
    if (!proof) {
      return false;
    }

    const hasOpenChannel = proof.rtc.some((entry) => entry.type === 'channel-open' && entry.state === 'open');
    const hasConnectedState = proof.rtc.some((entry) => entry.type === 'connection-state' && entry.state === 'connected');
    return hasOpenChannel || hasConnectedState;
  }, null, { timeout: 30000 });
}

async function runSmoke(baseUrl) {
  const downloadsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'pairdrop-live-proof-'));
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined;
  const hostResolverRules = process.env.PLAYWRIGHT_HOST_RESOLVER_RULES;
  const launchArgs = [];
  if (hostResolverRules) {
    launchArgs.push(`--host-resolver-rules=${hostResolverRules}`);
  }
  const browser = await chromium.launch({
    channel: executablePath ? undefined : 'chrome',
    executablePath,
    headless: process.env.PLAYWRIGHT_HEADFUL === '1' ? false : true,
    args: launchArgs
  });

  try {
    const senderContext = await browser.newContext({ acceptDownloads: true, serviceWorkers: 'block' });
    const receiverContext = await browser.newContext({ acceptDownloads: true, serviceWorkers: 'block', downloadsPath: downloadsDir });
    const sender = await senderContext.newPage();
    const receiver = await receiverContext.newPage();

    await Promise.all([prepareProofPage(sender), prepareProofPage(receiver)]);

    await sender.goto(`${baseUrl}/?init=public_room`, { waitUntil: 'networkidle' });
    await installProofHooks(sender);
    await sender.waitForFunction(() => !!sessionStorage.getItem('public_room_id'), null, { timeout: 30000 });
    const roomId = await sender.evaluate(() => sessionStorage.getItem('public_room_id'));
    assert.match(roomId, /^[a-z]{5}$/);

    await receiver.goto(`${baseUrl}/?room_id=${roomId}`, { waitUntil: 'networkidle' });
    await installProofHooks(receiver);

    const senderPeerId = await getSinglePeerId(sender);
    const receiverPeerId = await getSinglePeerId(receiver);
    assert.ok(senderPeerId);
    assert.ok(receiverPeerId);

    await sender.evaluate((text) => {
      Events.fire('send-text', {
        to: document.querySelector('x-peer').id,
        text
      });
    }, proofText);
    await receiver.waitForFunction((expected) => window.__pairdropProof.texts.includes(expected), proofText, { timeout: 30000 });
    await receiver.keyboard.press('Escape');

    await sender.evaluate((bytes) => {
      const file = new File([new Uint8Array(bytes)], 'proof.bin', { type: 'application/octet-stream' });
      Events.fire('files-selected', {
        files: [file],
        to: document.querySelector('x-peer').id
      });
    }, Array.from(proofBytes));

    await receiver.waitForFunction(() => document.querySelector('#accept-request')?.disabled === false, null, { timeout: 30000 });
    await receiver.evaluate(() => {
      Events.fire('respond-to-files-transfer-request', {
        to: document.querySelector('x-peer').id,
        accepted: true
      });
    });
    await receiver.waitForFunction(() => window.__pairdropProof.files.length > 0, null, { timeout: 30000 });

    const receivedFiles = await receiver.evaluate(() => window.__pairdropProof.files.at(-1));
    assert.equal(receivedFiles.length, 1);
    assert.equal(receivedFiles[0].name, 'proof.bin');
    assert.deepEqual(receivedFiles[0].bytes, Array.from(proofBytes));

    await waitForDataChannelEvidence(sender);
    await waitForDataChannelEvidence(receiver);

    const senderHealth = await sender.evaluate(async () => {
      const response = await fetch('/healthz');
      return response.json();
    });
    assert.equal(senderHealth.wsFallback, false);

    console.log(JSON.stringify({
      ok: true,
      baseUrl,
      roomId,
      textDelivered: true,
      fileDelivered: true,
      byteVerified: true
    }, null, 2));

    await senderContext.close();
    await receiverContext.close();
  } finally {
    await browser.close();
    await fs.rm(downloadsDir, { recursive: true, force: true });
  }
}

const explicitBaseUrl = parseArg('--base-url') ?? process.env.PAIRDROP_BASE_URL;
let fixture = null;

try {
  const baseUrl = explicitBaseUrl || (fixture = await startLocalPairDropServer({ cwd: process.cwd() })).baseUrl;
  await runSmoke(baseUrl);
} finally {
  if (fixture) {
    await fixture.stop();
  }
}

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import WebSocket from 'ws';
import { startLocalPairDropServer } from '../tools/proof/server-fixture.mjs';

let fixture;

before(async () => {
  fixture = await startLocalPairDropServer({ cwd: process.cwd() });
});

after(async () => {
  if (fixture) {
    await fixture.stop();
  }
});

test('healthz exposes bounded proof status', async () => {
  const response = await fetch(`${fixture.baseUrl}/healthz`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow, noarchive');

  const payload = await response.json();
  assert.equal(payload.status, 'ok');
  assert.equal(payload.marker, 'PAIRDROP-LIVE-PROOF OK');
  assert.equal(payload.wsFallback, false);
  assert.equal(payload.upstreamCommit, '31ec776fb304fd7ddf0eeffba41b1631f712887b');
});

test('root and robots carry anti-indexing and marker', async () => {
  const rootResponse = await fetch(fixture.baseUrl);
  const rootText = await rootResponse.text();
  assert.match(rootText, /PAIRDROP-LIVE-PROOF OK/);
  assert.match(rootText, /<meta name="robots" content="noindex, nofollow, noarchive">/);
  assert.equal(rootResponse.headers.get('x-pairdrop-live-proof'), 'PAIRDROP-LIVE-PROOF OK');

  const robotsResponse = await fetch(`${fixture.baseUrl}/robots.txt`);
  const robotsText = await robotsResponse.text();
  assert.match(robotsText, /Disallow: \//);
});

test('websocket signaling stays up and public room creation works with ws fallback disabled', async () => {
  const wsUrl = fixture.baseUrl.replace('http://', 'ws://') + '/server?webrtc_supported=true';
  const socket = new WebSocket(wsUrl);

  const messages = [];
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timed out waiting for websocket readiness.')), 15000);

    socket.on('message', (raw) => {
      const message = JSON.parse(raw.toString());
      messages.push(message);

      if (message.type === 'display-name') {
        socket.send(JSON.stringify({ type: 'create-public-room' }));
      }

      if (message.type === 'public-room-created') {
        clearTimeout(timeout);
        resolve();
      }
    });

    socket.on('error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
  });

  const wsConfig = messages.find((message) => message.type === 'ws-config');
  assert.ok(wsConfig);
  assert.equal(wsConfig.wsConfig.wsFallback, false);

  const roomCreated = messages.find((message) => message.type === 'public-room-created');
  assert.ok(roomCreated);
  assert.match(roomCreated.roomId, /^[a-z]{5}$/);

  socket.close();
});

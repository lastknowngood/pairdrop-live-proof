import { spawn } from 'node:child_process';
import { once } from 'node:events';
import net from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

async function getFreePort() {
  return await new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(address.port);
      });
    });
    server.on('error', reject);
  });
}

export async function waitForHttpOk(url, timeoutMs = 15000) {
  const startedAt = Date.now();
  let lastError = null;

  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(url, { redirect: 'manual', cache: 'no-store' });
      if (response.ok) {
        return response;
      }
      lastError = new Error(`Unexpected status ${response.status} for ${url}`);
    } catch (error) {
      lastError = error;
    }

    await delay(200);
  }

  throw lastError ?? new Error(`Timed out waiting for ${url}`);
}

export async function startLocalPairDropServer(options = {}) {
  const cwd = options.cwd ?? process.cwd();
  const port = options.port ?? await getFreePort();
  const env = {
    ...process.env,
    PORT: String(port),
    WS_FALLBACK: 'false',
    ...options.env
  };

  const child = spawn(process.execPath, ['server/index.js'], {
    cwd,
    env,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let stdout = '';
  let stderr = '';

  child.stdout.on('data', (chunk) => {
    stdout += chunk.toString();
  });

  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  child.on('exit', (code, signal) => {
    if (code !== null && code !== 0) {
      stderr += `\nProcess exited with code ${code}.`;
    }
    if (signal) {
      stderr += `\nProcess exited with signal ${signal}.`;
    }
  });

  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await waitForHttpOk(`${baseUrl}/healthz`);
  } catch (error) {
    child.kill('SIGTERM');
    throw new Error(`Failed to start local PairDrop server.\nSTDOUT:\n${stdout}\nSTDERR:\n${stderr}\n${error.message}`);
  }

  return {
    baseUrl,
    port,
    child,
    getStdout() {
      return stdout;
    },
    getStderr() {
      return stderr;
    },
    async stop() {
      if (child.exitCode !== null) {
        return;
      }

      child.kill('SIGTERM');
      await Promise.race([
        once(child, 'exit'),
        delay(5000).then(() => {
          if (child.exitCode === null) {
            child.kill('SIGKILL');
          }
        })
      ]);
    }
  };
}

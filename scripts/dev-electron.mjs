import { spawn } from 'node:child_process';
import http from 'node:http';

const DEV_URL = 'http://localhost:5173';

function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Timed out waiting for ${url}`));
          return;
        }
        setTimeout(check, 250);
      });
    };
    check();
  });
}

const vite = spawn('npx', ['vite', '--port', '5173'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

let electronProc = null;

function shutdown(code = 0) {
  if (electronProc && !electronProc.killed) {
    electronProc.kill();
  }
  if (!vite.killed) {
    vite.kill();
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

waitForServer(DEV_URL)
  .then(() => {
    electronProc = spawn('npx', ['electron', '.'], {
      stdio: 'inherit',
      shell: process.platform === 'win32',
      env: {
        ...process.env,
        ELECTRON_START_URL: DEV_URL,
      },
    });
    electronProc.on('close', (code) => {
      shutdown(code ?? 0);
    });
  })
  .catch((err) => {
    console.error(err);
    shutdown(1);
  });

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function findChrome() {
  const local = process.env.LOCALAPPDATA;
  const candidates = [
    process.env.CHROME_PATH,
    local && path.join(local, 'ms-playwright', 'chromium-1248', 'chrome-win64', 'chrome.exe'),
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  return candidates.find((candidate) => existsSync(candidate));
}

export async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

export async function launchCdpSession(chrome, {
  width = 1440,
  height = 900,
  deviceScaleFactor = 1,
  mobile = width <= 768,
  prefix = 'kuihua-cdp-',
} = {}) {
  const profile = mkdtempSync(path.join(os.tmpdir(), prefix));
  const port = await freePort();
  const browser = spawn(chrome, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--hide-crash-restore-bubble',
    'about:blank',
  ], { stdio: 'ignore' });

  let ws;
  let nextId = 0;
  const pending = new Map();
  const runtimeErrors = [];
  const consoleErrors = [];

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  const evaluate = async (expression) => {
    const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (response.exceptionDetails) {
      throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text || 'evaluation failed');
    }
    return response.result.value;
  };

  const navigate = async (url) => {
    await send('Page.navigate', { url });
    await sleep(650);
    for (let i = 0; i < 25; i++) {
      try {
        if (await evaluate('document.readyState') === 'complete') return;
      } catch {}
      await sleep(100);
    }
    throw new Error(`page did not load: ${url}`);
  };

  const setViewport = (w, h, opts = {}) => send('Emulation.setDeviceMetricsOverride', {
    width: w,
    height: h,
    deviceScaleFactor: opts.deviceScaleFactor ?? deviceScaleFactor,
    mobile: opts.mobile ?? (w <= 768),
  });

  const screenshot = async ({ format = 'png', quality } = {}) => {
    const params = { format };
    if (format === 'jpeg' && quality !== undefined) params.quality = quality;
    const { data } = await send('Page.captureScreenshot', params);
    return Buffer.from(data, 'base64');
  };

  const close = async () => {
    try { if (ws) await send('Browser.close'); } catch {}
    await sleep(200);
    try { browser.kill(); } catch {}
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };

  try {
    let pages;
    for (let i = 0; i < 80; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
        pages = list.filter((entry) => entry.type === 'page');
        if (pages.length) break;
      } catch {}
      await sleep(150);
    }
    if (!pages?.length) throw new Error('Chrome DevTools endpoint did not become available');
    ws = new WebSocket(pages[0].webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const waiter = pending.get(message.id);
        if (!waiter) return;
        pending.delete(message.id);
        message.error ? waiter.reject(new Error(message.error.message)) : waiter.resolve(message.result);
        return;
      }
      if (message.method === 'Runtime.exceptionThrown') {
        runtimeErrors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
      }
      if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
        consoleErrors.push(message.params.args.map((arg) => arg.value || arg.description || '').join(' '));
      }
    };
    await send('Page.enable');
    await send('Runtime.enable');
    await setViewport(width, height, { deviceScaleFactor, mobile });
    return { send, evaluate, navigate, setViewport, screenshot, close, runtimeErrors, consoleErrors };
  } catch (error) {
    await close();
    throw error;
  }
}

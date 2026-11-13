import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function capture() {
  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank'
  ]);

  await sleep(1500);
  const res = await fetch('http://127.0.0.1:9222/json');
  const tabs = await res.json();
  const pageTab = tabs.find(t => t.type === 'page' && !t.url.startsWith('chrome-extension://') && t.webSocketDebuggerUrl);
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  let msgId = 1;
  const pending = new Map();
  ws.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.id && pending.has(d.id)) {
      pending.get(d.id)(d.result);
      pending.delete(d.id);
    }
  };

  const send = (method, params = {}) => {
    const id = msgId++;
    return new Promise((resolve) => {
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  };

  await send('Page.enable');
  await send('Runtime.enable');

  console.log("Navigating to http://localhost:3000 ...");
  await send('Page.navigate', { url: 'http://localhost:3000' });

  // Wait for assets to be loaded
  for (let i = 0; i < 40; i++) {
    await sleep(250);
    const check = await send('Runtime.evaluate', {
      expression: 'window.__NSC_PERF__?.getStats()?.isLoaded',
      returnByValue: true
    });
    if (check.result?.value === true) {
      console.log(`Assets loaded in ${(i+1)*250}ms`);
      break;
    }
  }

  // 1. Move to Far Left: x=100, y=300
  console.log("Moving cursor to (100, 300)...");
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 100, y: 300 });
  await sleep(600); // let lerp settle
  const shotLeft = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scripts/screenshot_left.png', Buffer.from(shotLeft.data, 'base64'));
  const statsLeft = await send('Runtime.evaluate', { expression: 'window.__NSC_PERF__?.getStats()', returnByValue: true });
  console.log("Stats Left:", statsLeft.result?.value);

  // 2. Move to Center: x=960, y=300
  console.log("Moving cursor to (960, 300)...");
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 960, y: 300 });
  await sleep(600);
  const shotCenter = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scripts/screenshot_center.png', Buffer.from(shotCenter.data, 'base64'));
  const statsCenter = await send('Runtime.evaluate', { expression: 'window.__NSC_PERF__?.getStats()', returnByValue: true });
  console.log("Stats Center:", statsCenter.result?.value);

  // 3. Move to Far Right: x=1800, y=300
  console.log("Moving cursor to (1800, 300)...");
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1800, y: 300 });
  await sleep(600);
  const shotRight = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scripts/screenshot_right.png', Buffer.from(shotRight.data, 'base64'));
  const statsRight = await send('Runtime.evaluate', { expression: 'window.__NSC_PERF__?.getStats()', returnByValue: true });
  console.log("Stats Right:", statsRight.result?.value);

  ws.close();
  try { execSync('taskkill /f /im msedge.exe'); } catch {}

  const sizeL = fs.statSync('scripts/screenshot_left.png').size;
  const sizeC = fs.statSync('scripts/screenshot_center.png').size;
  const sizeR = fs.statSync('scripts/screenshot_right.png').size;
  console.log(`Saved screenshots! Left: ${sizeL}B, Center: ${sizeC}B, Right: ${sizeR}B`);
}

capture();


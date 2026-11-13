import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function inspectSign() {
  try { execSync('taskkill /f /im msedge.exe'); } catch {}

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
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await sleep(1500);

  // 1. Move outside sign
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 960, y: 300 });
  await sleep(300);
  const shotAbove = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scripts/inspect_above_sign.png', Buffer.from(shotAbove.data, 'base64'));

  // 2. Move directly onto sign
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 960, y: 550 });
  await sleep(100); // during the 300ms nod
  const shotDuringNod = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scripts/inspect_during_nod.png', Buffer.from(shotDuringNod.data, 'base64'));

  // 3. Wait 500ms after nod finished
  await sleep(500);
  const shotAfterNod = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scripts/inspect_after_nod.png', Buffer.from(shotAfterNod.data, 'base64'));

  const statsAfter = await send('Runtime.evaluate', {
    expression: 'window.__NSC_PERF__?.getStats()',
    returnByValue: true
  });
  console.log("Stats on sign after 500ms:", statsAfter.result?.value);

  ws.close();
  try { execSync('taskkill /f /im msedge.exe'); } catch {}
  console.log("Screenshots captured!");
}

inspectSign();


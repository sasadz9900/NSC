import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function main() {
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9223',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);

  await new Promise(r => setTimeout(r, 2000));
  const res = await fetch('http://127.0.0.1:9223/json');
  const tabs = await res.json();
  const pageTab = tabs.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  let id = 1;
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const curId = id++;
    const handler = (event) => {
      const d = JSON.parse(event.data);
      if (d.id === curId) {
        ws.removeEventListener('message', handler);
        if (d.error) reject(d.error);
        else resolve(d.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');

  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 3000));

  // Screenshot of Top Navigation on desktop
  const shotNav = await send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 0, y: 0, width: 1920, height: 180, scale: 1 }
  });
  fs.writeFileSync(path.join(ARTIFACTS_DIR, 'proof_nav_bar_current.png'), Buffer.from(shotNav.data, 'base64'));
  console.log('Saved proof_nav_bar_current.png');

  // Full screenshot of Achievements section top
  await send('Runtime.evaluate', { expression: `document.getElementById('our-achievements').scrollIntoView({ behavior: 'instant', block: 'start' })` });
  await new Promise(r => setTimeout(r, 800));

  const shotAch = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACTS_DIR, 'proof_achievements_viewport.png'), Buffer.from(shotAch.data, 'base64'));
  console.log('Saved proof_achievements_viewport.png');

  // Screenshot of Achievements awards shelf
  await send('Runtime.evaluate', { expression: `document.querySelector('#our-achievements .overflow-x-auto').scrollIntoView({ behavior: 'instant', block: 'center' })` });
  await new Promise(r => setTimeout(r, 800));

  const shotShelf = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACTS_DIR, 'proof_achievements_shelf.png'), Buffer.from(shotShelf.data, 'base64'));
  console.log('Saved proof_achievements_shelf.png');

  ws.close();
  edge.kill();
  console.log('Done capturing status.');
}

main().catch(console.error);

import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
try { execSync('taskkill /f /im msedge.exe'); } catch {}

const edge = spawn(EDGE_PATH, [
  '--headless=new',
  '--remote-debugging-port=9222',
  '--remote-allow-origins=*',
  '--window-size=1920,1080',
  'http://localhost:3000'
]);

setTimeout(async () => {
  const res = await fetch('http://127.0.0.1:9222/json');
  const tabs = await res.json();
  const pageTab = tabs.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let id = 1;
  const send = (m, p = {}) => new Promise(r => {
    const cur = id++;
    const handler = (e) => {
      const d = JSON.parse(e.data);
      if (d.id === cur) { ws.removeEventListener('message', handler); r(d.result); }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id: cur, method: m, params: p }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await new Promise(r => setTimeout(r, 2000));

  await send('Runtime.evaluate', { expression: 'document.getElementById("welcome").scrollIntoView()' });
  await new Promise(r => setTimeout(r, 2000));

  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd/welcome_page_live.png', Buffer.from(shot.data, 'base64'));
  console.log('Saved welcome_page_live.png');

  const imgs = await send('Runtime.evaluate', {
    expression: `(() => {
      const all = Array.from(document.querySelectorAll('#welcome img'));
      return all.map(img => ({
        src: img.src,
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        width: img.getBoundingClientRect().width,
        height: img.getBoundingClientRect().height,
        opacity: window.getComputedStyle(img).opacity,
        visibility: window.getComputedStyle(img).visibility,
        display: window.getComputedStyle(img).display
      }));
    })()`,
    returnByValue: true
  });
  console.log('Images in #welcome:', JSON.stringify(imgs.result?.value, null, 2));

  ws.close();
  try { execSync('taskkill /f /im msedge.exe'); } catch {}
  process.exit(0);
}, 1500);

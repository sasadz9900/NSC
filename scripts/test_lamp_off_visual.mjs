import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function test() {
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}
  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);
  await new Promise(r => setTimeout(r, 1500));
  const res = await fetch('http://127.0.0.1:9222/json');
  const tabs = await res.json();
  const pageTab = tabs.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  let id = 1;
  const send = (method, params = {}) => new Promise(resolve => {
    const curId = id++;
    const handler = (event) => {
      const d = JSON.parse(event.data);
      if (d.id === curId) {
        ws.removeEventListener('message', handler);
        resolve(d.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });

  await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 2000));
  await send('Runtime.evaluate', { expression: "document.getElementById('sofa').scrollIntoView()" });
  await new Promise(r => setTimeout(r, 600));

  // Turn lamp off
  await send('Runtime.evaluate', { expression: "document.querySelector('button[aria-label=\"Toggle the hanging lamp\"]').click()" });
  await new Promise(r => setTimeout(r, 600));

  // Inject test styling:
  // 1. Dimming layer above sofa (z-index: 35)
  // 2. Soft multiply vignette on bulb
  await send('Runtime.evaluate', { expression: `(() => {
    let container = document.querySelector('#sofa .relative.w-full.max-w-\\\\[1671px\\\\]') || document.querySelector('#sofa > div > div');
    
    // Ambient dimming across room, wall, and sofa area
    let dim = document.createElement('div');
    dim.id = 'test-ambient-dim';
    dim.style.position = 'absolute';
    dim.style.inset = '0';
    dim.style.zIndex = '35';
    dim.style.pointerEvents = 'none';
    dim.style.background = 'radial-gradient(ellipse 55% 65% at 59% 26%, rgba(5, 12, 7, 0.42) 0%, rgba(5, 12, 7, 0.28) 45%, rgba(4, 10, 6, 0.12) 70%, transparent 88%)';
    container.appendChild(dim);

    // Natural multiply unlit bulb cooler
    let bulb = document.createElement('div');
    bulb.id = 'test-bulb-cooler';
    bulb.style.position = 'absolute';
    bulb.style.left = '56.1%';
    bulb.style.top = '21.5%';
    bulb.style.width = '5.4%';
    bulb.style.height = '8.6%';
    bulb.style.zIndex = '36';
    bulb.style.pointerEvents = 'none';
    bulb.style.mixBlendMode = 'multiply';
    bulb.style.borderRadius = '38% 38% 46% 46%';
    bulb.style.background = 'radial-gradient(ellipse 48% 54% at 50% 46%, rgba(40, 26, 18, 0.85) 0%, rgba(55, 38, 26, 0.68) 55%, rgba(65, 46, 30, 0.28) 80%, transparent 100%)';
    bulb.style.filter = 'blur(1px)';
    container.appendChild(bulb);
  })()` });

  await new Promise(r => setTimeout(r, 600));
  const snap = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd/test_lamp_off_styling.png', Buffer.from(snap.data, 'base64'));
  console.log('Test lamp off screenshot captured successfully');

  ws.close();
  edge.kill();
}
test().catch(e => console.error(e));


import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function check() {
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}
  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);
  await new Promise(r => setTimeout(r, 1600));
  const res = await fetch('http://127.0.0.1:9222/json');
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
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 3000));

  // Check section positions:
  const info = await send('Runtime.evaluate', {
    expression: `(() => {
      const p1 = document.getElementById('hero')?.getBoundingClientRect();
      const p2 = document.getElementById('welcome')?.getBoundingClientRect();
      const p3 = document.getElementById('sofa')?.getBoundingClientRect();
      const p4 = document.getElementById('break-time')?.getBoundingClientRect();
      return JSON.stringify({
        scrollY: window.scrollY,
        hero: p1,
        welcome: p2,
        sofa: p3,
        breakTime: p4,
        docHeight: document.documentElement.scrollHeight
      }, null, 2);
    })()`
  });
  console.log('Before scroll:', info.result.value);

  // Now scroll to #break-time
  await send('Runtime.evaluate', {
    expression: "document.getElementById('break-time').scrollIntoView({behavior: 'instant', block: 'start'})"
  });
  await new Promise(r => setTimeout(r, 1500));

  const infoAfter = await send('Runtime.evaluate', {
    expression: `(() => {
      const p4 = document.getElementById('break-time')?.getBoundingClientRect();
      return JSON.stringify({
        scrollY: window.scrollY,
        breakTime: p4,
        windowH: window.innerHeight
      }, null, 2);
    })()`
  });
  console.log('After scroll:', infoAfter.result.value);

  const snap = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd/debug_viewport_after_scroll.png', Buffer.from(snap.data, 'base64'));
  console.log('Saved debug_viewport_after_scroll.png');

  ws.close();
  try { edge.kill(); } catch {}
}

check().catch(console.error);

import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function runVerification() {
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

  // 1. Desktop Viewport (1920x1080)
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false
  });

  console.log('Navigating to http://localhost:3000...');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 3000));

  console.log('Scrolling to #sofa...');
  await send('Runtime.evaluate', { expression: "document.getElementById('sofa').scrollIntoView({behavior: 'instant'})" });
  
  // Wait for visible images in sofa section with a safe timeout
  await send('Runtime.evaluate', {
    expression: `new Promise(resolve => {
      setTimeout(resolve, 2000);
      const visibleImgs = Array.from(document.querySelectorAll('#sofa img')).filter(img => img.offsetParent !== null);
      if (visibleImgs.length === 0) return resolve();
      Promise.all(visibleImgs.map(img => {
        if (img.complete) return Promise.resolve();
        return new Promise(res => { img.onload = img.onerror = res; });
      })).then(resolve);
    })`,
    awaitPromise: true
  });
  await new Promise(r => setTimeout(r, 1200));

  // Screenshot 1: Desktop Lamp ON
  const snap1 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd/live_desktop_lamp_on.png', Buffer.from(snap1.data, 'base64'));
  console.log('Captured live_desktop_lamp_on.png');

  // Toggle Lamp OFF
  console.log('Toggling lamp OFF...');
  await send('Runtime.evaluate', { expression: "document.querySelector('button[aria-label=\"Toggle the hanging lamp\"]').click()" });
  await new Promise(r => setTimeout(r, 900));

  // Screenshot 2: Desktop Lamp OFF
  const snap2 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd/live_desktop_lamp_off.png', Buffer.from(snap2.data, 'base64'));
  console.log('Captured live_desktop_lamp_off.png');

  // 2. Mobile Viewport (390x844)
  console.log('Switching to mobile viewport (390x844)...');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true
  });
  await new Promise(r => setTimeout(r, 1000));
  await send('Runtime.evaluate', { expression: "document.getElementById('sofa').scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 800));

  // Toggle Lamp back ON for mobile
  await send('Runtime.evaluate', { expression: "document.querySelector('button[aria-label=\"Toggle the hanging lamp\"]').click()" });
  await new Promise(r => setTimeout(r, 800));

  // Screenshot 3: Mobile Lamp ON
  const snap3 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd/live_mobile_lamp_on.png', Buffer.from(snap3.data, 'base64'));
  console.log('Captured live_mobile_lamp_on.png');

  // Toggle Lamp OFF for mobile
  await send('Runtime.evaluate', { expression: "document.querySelector('button[aria-label=\"Toggle the hanging lamp\"]').click()" });
  await new Promise(r => setTimeout(r, 800));

  // Screenshot 4: Mobile Lamp OFF
  const snap4 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd/live_mobile_lamp_off.png', Buffer.from(snap4.data, 'base64'));
  console.log('Captured live_mobile_lamp_off.png');

  ws.close();
  edge.kill();
  console.log('All live verifications completed successfully!');
}

runVerification().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});

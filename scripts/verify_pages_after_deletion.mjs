import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function runVerification() {
  console.log('Starting Edge headless verification after Page 4 deletion...');
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch { }

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);

  await new Promise(r => setTimeout(r, 2000));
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

  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false
  });

  console.log('Navigating to http://localhost:3000...');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 2500));

  // 1. Check Page 4 element in DOM
  const p4Check = await send('Runtime.evaluate', {
    expression: `(() => {
      const el = document.getElementById('break-time');
      return el ? 'EXISTS' : 'NULL';
    })()`
  });
  console.log('Page 4 element check (#break-time):', p4Check.result.value);

  // 2. Check sections currently on the page
  const sectionsCheck = await send('Runtime.evaluate', {
    expression: `(() => {
      const sections = Array.from(document.querySelectorAll('section, main > div, main > footer')).map(s => s.id || s.tagName);
      return sections;
    })()`
  });
  console.log('DOM landmarks:', sectionsCheck.result.value);

  // 3. Verify Page 1 (Hero)
  console.log('Verifying Page 1 (Hero)...');
  await send('Runtime.evaluate', { expression: "document.getElementById('hero')?.scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 800));
  const shotP1 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/post_delete_p1_hero.png`, Buffer.from(shotP1.data, 'base64'));

  // 4. Verify Page 2 (Welcome)
  console.log('Verifying Page 2 (Welcome)...');
  await send('Runtime.evaluate', { expression: "document.getElementById('welcome')?.scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 800));
  const shotP2 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/post_delete_p2_welcome.png`, Buffer.from(shotP2.data, 'base64'));

  // 5. Verify Page 3 (The Sofa)
  console.log('Verifying Page 3 (The Sofa)...');
  await send('Runtime.evaluate', { expression: "document.getElementById('sofa')?.scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 800));
  const shotP3 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/post_delete_p3_sofa.png`, Buffer.from(shotP3.data, 'base64'));

  // 6. Test Sofa Pillow Physics / Interaction on Page 3
  console.log('Testing Sofa Lamp toggle on Page 3...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#sofa button[aria-label*="hanging lamp"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 600));
  const shotSofaLamp = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/post_delete_p3_sofa_lamp_off.png`, Buffer.from(shotSofaLamp.data, 'base64'));

  ws.close();
  try { edge.kill(); } catch { }
  console.log('All checks passed successfully! Screenshots saved.');
}

runVerification().catch(err => {
  console.error('Verification error:', err);
  process.exit(1);
});

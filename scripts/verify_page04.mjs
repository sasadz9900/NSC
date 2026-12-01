import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function runVerification() {
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch { }

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);

  await new Promise(r => setTimeout(r, 1800));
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

  // =========================================================
  // 1. DESKTOP VIEWPORT (1920x1080)
  // =========================================================
  console.log('--- 1. Testing Desktop Viewport (1920x1080) ---');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false
  });

  console.log('Navigating to http://localhost:3000...');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 3000));

  // Scroll to #break-time
  console.log('Scrolling to #break-time...');
  await send('Runtime.evaluate', { expression: "document.getElementById('break-time').scrollIntoView({behavior: 'instant'})" });
  await send('Runtime.evaluate', {
    expression: `new Promise(resolve => {
      const imgs = Array.from(document.querySelectorAll('#break-time img'));
      if (imgs.length === 0) return resolve();
      Promise.all(imgs.map(img => {
        if (img.complete) return Promise.resolve();
        return new Promise(res => { img.onload = img.onerror = res; });
      })).then(resolve);
      setTimeout(resolve, 3000);
    })`,
    awaitPromise: true
  });
  await new Promise(r => setTimeout(r, 1500));

  // Screenshot 1: Desktop Idle State
  const snapIdle = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_desktop_idle.png`, Buffer.from(snapIdle.data, 'base64'));
  console.log('✓ Captured page04_desktop_idle.png');

  // Interaction 1: NSC Girl Coffee Sip
  console.log('Triggering NSC Girl coffee sip...');
  await send('Runtime.evaluate', {
    expression: "document.querySelector('#break-time [aria-label=\"Click NSC Girl to take a coffee sip\"]').click()"
  });
  await new Promise(r => setTimeout(r, 450));

  const snapSip = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_desktop_girl_sipping.png`, Buffer.from(snapSip.data, 'base64'));
  console.log('✓ Captured page04_desktop_girl_sipping.png');

  await new Promise(r => setTimeout(r, 1200)); // wait for sip to complete

  // Interaction 2: CLATRONIC Single-Cup Coffee Machine
  console.log('Triggering CLATRONIC power switch...');
  await send('Runtime.evaluate', {
    expression: "document.querySelector('#break-time button[aria-label*=\"CLATRONIC\"]').click()"
  });
  await new Promise(r => setTimeout(r, 1200)); // wait for brewing to start

  const snapBrew = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_desktop_coffee_brewing.png`, Buffer.from(snapBrew.data, 'base64'));
  console.log('✓ Captured page04_desktop_coffee_brewing.png');

  console.log('Waiting for brewing completion and chime...');
  await new Promise(r => setTimeout(r, 2600));

  const snapReady = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_desktop_coffee_ready.png`, Buffer.from(snapReady.data, 'base64'));
  console.log('✓ Captured page04_desktop_coffee_ready.png');

  // Interaction 3: Brandt Microwave
  console.log('Triggering Brandt microwave timer dial...');
  await send('Runtime.evaluate', {
    expression: "document.querySelector('#break-time button[aria-label*=\"timer dial\"]').click()"
  });
  await new Promise(r => setTimeout(r, 2000)); // wait for heating in progress

  const snapHeating = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_desktop_microwave_heating.png`, Buffer.from(snapHeating.data, 'base64'));
  console.log('✓ Captured page04_desktop_microwave_heating.png');

  console.log('Waiting for microwave cycle finish (6s demo)...');
  await new Promise(r => setTimeout(r, 5500)); // wait for alarm & door swing

  const snapDoorOpen = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_desktop_microwave_door_open.png`, Buffer.from(snapDoorOpen.data, 'base64'));
  console.log('✓ Captured page04_desktop_microwave_door_open.png');

  // Interaction 4: Food click -> Club Rule Notice Modal
  console.log('Clicking lasagna food sample to trigger club rule modal...');
  await send('Runtime.evaluate', {
    expression: "document.querySelector('#break-time [aria-label=\"Inspect heated food sample\"]').click()"
  });
  await new Promise(r => setTimeout(r, 600));

  const snapRule = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_desktop_rule_modal.png`, Buffer.from(snapRule.data, 'base64'));
  console.log('✓ Captured page04_desktop_rule_modal.png');

  // Dismiss modal
  await send('Runtime.evaluate', {
    expression: "document.querySelector('#break-time [aria-label=\"Close rule notice\"]').click()"
  });
  await new Promise(r => setTimeout(r, 600));

  // =========================================================
  // 2. MOBILE VIEWPORT (390x844)
  // =========================================================
  console.log('--- 2. Testing Mobile Viewport (390x844) ---');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true
  });
  await new Promise(r => setTimeout(r, 800));

  await send('Runtime.evaluate', { expression: "document.getElementById('break-time').scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 1200));

  const snapMobile = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_mobile_idle.png`, Buffer.from(snapMobile.data, 'base64'));
  console.log('✓ Captured page04_mobile_idle.png');

  // =========================================================
  // 3. VERIFY PAGES 1, 2, AND 3 INTACT
  // =========================================================
  console.log('--- 3. Verifying Pages 1, 2, 3 intact ---');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false
  });
  await new Promise(r => setTimeout(r, 600));

  // Page 1: Hero
  await send('Runtime.evaluate', { expression: "window.scrollTo(0, 0)" });
  await new Promise(r => setTimeout(r, 800));
  const snapP1 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/verify_p1_intact.png`, Buffer.from(snapP1.data, 'base64'));
  console.log('✓ Captured verify_p1_intact.png');

  // Page 2: Welcome
  await send('Runtime.evaluate', { expression: "document.getElementById('welcome').scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 800));
  const snapP2 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/verify_p2_intact.png`, Buffer.from(snapP2.data, 'base64'));
  console.log('✓ Captured verify_p2_intact.png');

  // Page 3: Sofa
  await send('Runtime.evaluate', { expression: "document.getElementById('sofa').scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 800));
  const snapP3 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/verify_p3_intact.png`, Buffer.from(snapP3.data, 'base64'));
  console.log('✓ Captured verify_p3_intact.png');

  ws.close();
  try { edge.kill(); } catch { }
  console.log('=== All verifications completed successfully! ===');
}

runVerification().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});

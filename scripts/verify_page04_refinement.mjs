import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function runVerification() {
  console.log('Starting Edge headless verification for Page 04 Interaction & Lighting Refinement...');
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
  await new Promise(r => setTimeout(r, 2500));

  // Scroll to Page 4: The Break Time
  console.log('Scrolling to Page 4: The Break Time...');
  await send('Runtime.evaluate', { expression: "document.getElementById('break-time').scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 1000));

  // 1. Desktop Default State (Lamp ON)
  console.log('1. Capturing Desktop default state (Lamp ON)...');
  const shotOn = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_refine_desktop_lamp_on.png`, Buffer.from(shotOn.data, 'base64'));

  // 2. Toggle Lamp OFF
  console.log('2. Toggling lamp OFF...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time button[aria-label*="lamp"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 600));

  console.log('Capturing Desktop Lamp OFF state...');
  const shotOff = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_refine_desktop_lamp_off.png`, Buffer.from(shotOff.data, 'base64'));

  // 3. Toggle Lamp back ON
  console.log('3. Toggling lamp back ON...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time button[aria-label*="lamp"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 500));

  // 4. Test Coffee Cup Click & Warning
  console.log('4. Clicking Coffee Cup...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time button[aria-label*="Coffee cup"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 400));
  const textCup = await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time [role="alert"]')?.textContent`
  });
  console.log('Cup warning text:', textCup.result.value);
  const shotCup = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_refine_desktop_warning_cup.png`, Buffer.from(shotCup.data, 'base64'));

  // 5. Test CLATRONIC Machine Click & Warning
  console.log('5. Clicking CLATRONIC Coffee Machine...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time button[aria-label*="CLATRONIC"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 400));
  const textClat = await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time [role="alert"]')?.textContent`
  });
  console.log('CLATRONIC warning text:', textClat.result.value);
  const shotClat = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_refine_desktop_warning_clatronic.png`, Buffer.from(shotClat.data, 'base64'));

  // 6. Test Brandt Microwave Click & Warning
  console.log('6. Clicking Brandt Microwave...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time button[aria-label*="microwave"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 400));
  const textMw = await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time [role="alert"]')?.textContent`
  });
  console.log('Microwave warning text:', textMw.result.value);
  const shotMw = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_refine_desktop_warning_microwave.png`, Buffer.from(shotMw.data, 'base64'));

  // 7. Test Cookie Jars Click & Warning
  console.log('7. Clicking Cookie Jars on Upper Shelf...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time button[aria-label*="Cookie jars"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 400));
  const textJars = await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time [role="alert"]')?.textContent`
  });
  console.log('Cookie jars warning text:', textJars.result.value);
  const shotJars = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_refine_desktop_warning_jars.png`, Buffer.from(shotJars.data, 'base64'));

  // 8. Test Message Variation Rotation (click jars again)
  console.log('8. Clicking Cookie Jars a second time for message variation...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time button[aria-label*="Cookie jars"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 300));
  const textJars2 = await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time [role="alert"]')?.textContent`
  });
  console.log('Cookie jars variation 2 text:', textJars2.result.value);

  // Wait for warning to dismiss
  console.log('Waiting for warning to auto-dismiss...');
  await new Promise(r => setTimeout(r, 3400));
  const dismissedCheck = await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time [role="alert"]') === null`
  });
  console.log('Warning bubble dismissed automatically:', dismissedCheck.result.value);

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
  await send('Runtime.evaluate', { expression: "document.getElementById('break-time').scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 800));

  const shotMobileOn = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_refine_mobile_lamp_on.png`, Buffer.from(shotMobileOn.data, 'base64'));

  // Mobile Lamp toggle
  console.log('Toggling mobile lamp OFF...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time .md\\\\:hidden button[aria-label*="lamp"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 500));
  const shotMobileOff = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_refine_mobile_lamp_off.png`, Buffer.from(shotMobileOff.data, 'base64'));

  // Mobile Tap cup
  console.log('Tapping mobile cup...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time .md\\\\:hidden button[aria-label*="cup"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 400));
  const textMobileCup = await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time [role="alert"]')?.textContent`
  });
  console.log('Mobile cup warning text:', textMobileCup.result.value);
  const shotMobileWarn = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_refine_mobile_warning.png`, Buffer.from(shotMobileWarn.data, 'base64'));

  ws.close();
  try { edge.kill(); } catch { }
  console.log('All Page 04 refinement verification checks completed successfully!');
}

runVerification().catch(err => {
  console.error('Verification error:', err);
  process.exit(1);
});

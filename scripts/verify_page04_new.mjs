import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function runVerification() {
  console.log('Starting Edge headless verification for Page 04 replacement...');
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
  await new Promise(r => setTimeout(r, 3000));

  // Check Pages 1, 2, 3 intact
  console.log('Verifying Page 1 (Hero)...');
  await send('Runtime.evaluate', { expression: "document.getElementById('hero')?.scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 1000));
  const shotP1 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_verify_p1_intact.png`, Buffer.from(shotP1.data, 'base64'));

  console.log('Verifying Page 2 (Welcome)...');
  await send('Runtime.evaluate', { expression: "document.getElementById('welcome')?.scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 1000));
  const shotP2 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_verify_p2_intact.png`, Buffer.from(shotP2.data, 'base64'));

  console.log('Verifying Page 3 (The Sofa)...');
  await send('Runtime.evaluate', { expression: "document.getElementById('sofa')?.scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 1000));
  const shotP3 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_verify_p3_intact.png`, Buffer.from(shotP3.data, 'base64'));

  // =========================================================
  // PAGE 4: THE BREAK TIME
  // =========================================================
  console.log('--- 2. Verifying Page 4 (The Break Time) ---');
  await send('Runtime.evaluate', { expression: "document.getElementById('break-time').scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 1500));

  // Capture default state (Lamp ON)
  console.log('Capturing Desktop default state (Lamp ON)...');
  const shotOn = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_desktop_lamp_on.png`, Buffer.from(shotOn.data, 'base64'));
  fs.writeFileSync('verify_p4_lamp_on.png', Buffer.from(shotOn.data, 'base64'));

  // Toggle Lamp OFF
  console.log('Toggling lamp OFF...');
  const lampToggleResult = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('#break-time button[aria-label*="hanging lamp"]');
        if (btn) { btn.click(); return 'clicked lamp'; }
        return 'lamp button not found';
      })()
    `
  });
  console.log('Lamp click result:', lampToggleResult.result.value);
  await new Promise(r => setTimeout(r, 800));

  // Capture Lamp OFF state
  console.log('Capturing Desktop Lamp OFF state...');
  const shotOff = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_desktop_lamp_off.png`, Buffer.from(shotOff.data, 'base64'));
  fs.writeFileSync('verify_p4_lamp_off.png', Buffer.from(shotOff.data, 'base64'));

  // Toggle Lamp back ON
  console.log('Toggling lamp back ON...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time button[aria-label*="hanging lamp"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 600));

  // Test Coffee Sip Interaction
  console.log('Clicking NSC Girl to trigger coffee sipping sequence...');
  const sipClickResult = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const btn = document.querySelector('#break-time button[aria-label*="coffee"]');
        if (btn) { btn.click(); return 'clicked girl sip'; }
        return 'girl sip button not found';
      })()
    `
  });
  console.log('Sip click result:', sipClickResult.result.value);

  // Wait 450ms for sipping pose & speech bubble to appear
  await new Promise(r => setTimeout(r, 450));
  console.log('Capturing Desktop Girl Sipping state (with speech bubble & sip pose)...');
  const shotSip = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_desktop_girl_sipping.png`, Buffer.from(shotSip.data, 'base64'));
  fs.writeFileSync('verify_p4_girl_sipping.png', Buffer.from(shotSip.data, 'base64'));

  // Wait for return to idle (total sequence ~1500ms)
  await new Promise(r => setTimeout(r, 1200));
  console.log('Capturing Desktop Girl returned to idle seated pose...');
  const shotIdle = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_desktop_idle_returned.png`, Buffer.from(shotIdle.data, 'base64'));

  // Test Return to Sofa Button
  console.log('Testing Return to Sofa navigation button...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time button[aria-label*="Sofa"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 1200));
  const currentScrollY = await send('Runtime.evaluate', { expression: 'window.scrollY' });
  console.log('Current scrollY after clicking Return to Sofa:', currentScrollY.result.value);

  // =========================================================
  // 2. MOBILE VIEWPORT (390x844)
  // =========================================================
  console.log('--- 3. Testing Mobile Viewport (390x844) ---');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true
  });

  await send('Runtime.evaluate', { expression: "document.getElementById('break-time').scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 1000));

  console.log('Capturing Mobile default state (Lamp ON)...');
  const shotMobileOn = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_mobile_lamp_on.png`, Buffer.from(shotMobileOn.data, 'base64'));
  fs.writeFileSync('verify_p4_mobile_on.png', Buffer.from(shotMobileOn.data, 'base64'));

  // Mobile Lamp Toggle
  console.log('Toggling lamp on Mobile...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time .md\\\\:hidden button[aria-label*="lamp"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 600));

  console.log('Capturing Mobile Lamp OFF state...');
  const shotMobileOff = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_mobile_lamp_off.png`, Buffer.from(shotMobileOff.data, 'base64'));
  fs.writeFileSync('verify_p4_mobile_off.png', Buffer.from(shotMobileOff.data, 'base64'));

  // Mobile Coffee Sip
  console.log('Tapping character on Mobile to sip coffee...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time .md\\\\:hidden button[aria-label*="sip"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 450));

  console.log('Capturing Mobile Girl Sipping state...');
  const shotMobileSip = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_mobile_girl_sipping.png`, Buffer.from(shotMobileSip.data, 'base64'));

  ws.close();
  try { edge.kill(); } catch { }
  console.log('Verification completed successfully! All screenshots saved.');
}

runVerification().catch(err => {
  console.error('Verification error:', err);
  process.exit(1);
});

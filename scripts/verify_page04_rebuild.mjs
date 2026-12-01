import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function runVerification() {
  console.log('Starting Edge headless verification for Page 04 Rebuild...');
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

  // Verify Pages 1, 2, 3 intact first
  console.log('Checking Page 1 (Hero)...');
  await send('Runtime.evaluate', { expression: "document.getElementById('hero')?.scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 800));
  const shotP1 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/rebuild_p1_intact.png`, Buffer.from(shotP1.data, 'base64'));

  console.log('Checking Page 2 (Welcome)...');
  await send('Runtime.evaluate', { expression: "document.getElementById('welcome')?.scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 800));
  const shotP2 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/rebuild_p2_intact.png`, Buffer.from(shotP2.data, 'base64'));

  console.log('Checking Page 3 (The Sofa)...');
  await send('Runtime.evaluate', { expression: "document.getElementById('sofa')?.scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 800));
  const shotP3 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/rebuild_p3_intact.png`, Buffer.from(shotP3.data, 'base64'));

  // Scroll to Page 4: The Break Time
  console.log('--- 2. Testing Page 4: The Break Time (Desktop 1920x1080) ---');
  await send('Runtime.evaluate', { expression: "document.getElementById('break-time').scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 1000));

  // Desktop Default State (Lamp ON)
  console.log('Capturing Desktop default state (Lamp ON)...');
  const shotDesktopOn = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_rebuild_desktop_lamp_on.png`, Buffer.from(shotDesktopOn.data, 'base64'));
  fs.writeFileSync('verify_rebuild_desktop_lamp_on.png', Buffer.from(shotDesktopOn.data, 'base64'));

  // Toggle Lamp OFF
  console.log('Toggling lamp OFF...');
  const lampOffRes = await send('Runtime.evaluate', {
    expression: `(() => {
      const btn = document.querySelector('#break-time button[aria-label*="lamp"]');
      if (btn) { btn.click(); return 'clicked lamp'; }
      return 'lamp not found';
    })()`
  });
  console.log('Lamp click:', lampOffRes.result.value);
  await new Promise(r => setTimeout(r, 600));

  console.log('Capturing Desktop Lamp OFF state...');
  const shotDesktopOff = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_rebuild_desktop_lamp_off.png`, Buffer.from(shotDesktopOff.data, 'base64'));
  fs.writeFileSync('verify_rebuild_desktop_lamp_off.png', Buffer.from(shotDesktopOff.data, 'base64'));

  // Toggle Lamp back ON
  console.log('Toggling lamp back ON...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time button[aria-label*="lamp"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 500));

  // Test Coffee Cup Click & Warning Reaction
  console.log('Clicking stationary coffee cup to trigger warning interaction...');
  const cupClickRes = await send('Runtime.evaluate', {
    expression: `(() => {
      const btn = document.querySelector('#break-time button[aria-label*="Coffee cup"]');
      if (btn) { btn.click(); return 'clicked coffee cup'; }
      return 'coffee cup not found';
    })()`
  });
  console.log('Cup click:', cupClickRes.result.value);
  await new Promise(r => setTimeout(r, 400));

  // Verify speech bubble text
  const bubbleTextRes = await send('Runtime.evaluate', {
    expression: `(() => {
      const bubble = document.querySelector('#break-time [role="alert"]');
      return bubble ? bubble.textContent : 'NO BUBBLE';
    })()`
  });
  console.log('Speech bubble text:', bubbleTextRes.result.value);

  console.log('Capturing Desktop Warning Reaction state with speech bubble...');
  const shotWarning = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_rebuild_desktop_warning.png`, Buffer.from(shotWarning.data, 'base64'));
  fs.writeFileSync('verify_rebuild_desktop_warning.png', Buffer.from(shotWarning.data, 'base64'));

  // Wait for warning timeout (~3500ms) to confirm return to idle
  console.log('Waiting for warning to auto-dismiss...');
  await new Promise(r => setTimeout(r, 3600));
  const shotReturnedIdle = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_rebuild_desktop_idle_returned.png`, Buffer.from(shotReturnedIdle.data, 'base64'));

  // Test Return to Sofa button
  console.log('Testing Return to Sofa navigation...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#break-time button[aria-label*="Sofa"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 1200));
  const scrollYRes = await send('Runtime.evaluate', { expression: 'window.scrollY' });
  console.log('ScrollY after clicking Return to Sofa:', scrollYRes.result.value);

  // =========================================================
  // 3. RESPONSIVE VIEWPORT TESTS
  // =========================================================
  const viewports = [
    { name: '1440x900', w: 1440, h: 900, mobile: false },
    { name: '1024x768', w: 1024, h: 768, mobile: false },
    { name: '390x844', w: 390, h: 844, mobile: true },
    { name: '360x800', w: 360, h: 800, mobile: true },
  ];

  for (const vp of viewports) {
    console.log(`--- Testing Viewport: ${vp.name} ---`);
    await send('Emulation.setDeviceMetricsOverride', {
      width: vp.w,
      height: vp.h,
      deviceScaleFactor: vp.mobile ? 2 : 1,
      mobile: vp.mobile
    });
    await send('Runtime.evaluate', { expression: "document.getElementById('break-time').scrollIntoView({behavior: 'instant'})" });
    await new Promise(r => setTimeout(r, 800));

    // If mobile, test mobile cup tap
    if (vp.mobile && vp.name === '390x844') {
      console.log('Testing mobile cup tap on 390x844...');
      await send('Runtime.evaluate', {
        expression: `document.querySelector('#break-time .md\\\\:hidden button[aria-label*="cup"]')?.click()`
      });
      await new Promise(r => setTimeout(r, 400));
      const shotMobileWarn = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(`${ARTIFACTS_DIR}/page04_rebuild_mobile_warning_390.png`, Buffer.from(shotMobileWarn.data, 'base64'));
      await new Promise(r => setTimeout(r, 3600));
    }

    const shotVp = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`${ARTIFACTS_DIR}/page04_rebuild_${vp.name}.png`, Buffer.from(shotVp.data, 'base64'));
  }

  ws.close();
  try { edge.kill(); } catch { }
  console.log('Verification completed successfully! All responsive screenshots saved.');
}

runVerification().catch(err => {
  console.error('Verification error:', err);
  process.exit(1);
});

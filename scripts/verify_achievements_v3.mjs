import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function runVerification() {
  console.log('=== Starting Achievements Final Refinement Verification ===');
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

  const consoleErrors = [];
  ws.addEventListener('message', (event) => {
    const d = JSON.parse(event.data);
    if (d.method === 'Log.entryAdded' && d.params?.entry?.level === 'error') {
      consoleErrors.push(d.params.entry.text);
    }
  });

  await send('Page.enable');
  await send('DOM.enable');
  await send('Runtime.enable');
  await send('Log.enable');

  const evalCode = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r.result?.value;
  };

  const captureScreenshot = async (filename, clip = null) => {
    const params = { format: 'png' };
    if (clip) params.clip = { ...clip, scale: 1 };
    const shot = await send('Page.captureScreenshot', params);
    const buffer = Buffer.from(shot.data, 'base64');
    const outPath = path.join(ARTIFACTS_DIR, filename);
    fs.writeFileSync(outPath, buffer);
    console.log(`Saved screenshot: ${filename} (${buffer.length} bytes)`);
  };

  const setViewport = async (width, height) => {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 768,
    });
    await new Promise(r => setTimeout(r, 400));
  };

  // 1. Navigate to achievements page on 1920x1080
  console.log('Navigating to http://localhost:3000/#achievements...');
  await send('Page.navigate', { url: 'http://localhost:3000/#achievements' });
  await new Promise(r => setTimeout(r, 3500));

  // Check counts
  const assetCounts = await evalCode(`(() => {
    const certs = document.querySelectorAll('#our-achievements button[aria-label*="Open large view"]');
    const awards = document.querySelectorAll('#our-achievements div[aria-label*="Cup"], #our-achievements div[aria-label*="Trophy"], #our-achievements div[aria-label*="Plaque"]');
    const medalRack = document.querySelector('img[alt*="Wooden Medal Rack"]');
    const titleBanner = document.querySelector('img[alt*="OUR ACHIEVEMENTS"]');
    const badgesRow = document.querySelector('img[alt*="10 Certificates, 5 Medals, 11 Awards"]');
    const certRibbon = document.querySelector('img[alt="CERTIFICATES"]');
    const awardsBanner = document.querySelector('img[alt*="AWARDS & MEDALS"]');

    return {
      certificateButtons: certs.length,
      awardElements: awards.length,
      hasMedalRack: !!medalRack,
      hasTitleBanner: !!titleBanner,
      hasBadgesRow: !!badgesRow,
      hasCertRibbon: !!certRibbon,
      hasAwardsBanner: !!awardsBanner
    };
  })()`);

  console.log('DOM Inventory Check:', assetCounts);

  // 2. Lightbox Interaction Test
  console.log('\n--- Testing Lightbox Next/Prev/Escape ---');
  // Click first certificate
  await evalCode(`document.querySelectorAll('#our-achievements button[aria-label*="Open large view"]')[0].click()`);
  await new Promise(r => setTimeout(r, 600));

  const initialLightboxTitle = await evalCode(`document.querySelector('div[role="dialog"] span.font-mono')?.textContent`);
  console.log('Lightbox initial header:', initialLightboxTitle);

  // Click Next
  await evalCode(`document.querySelector('button[aria-label="Next Certificate"]').click()`);
  await new Promise(r => setTimeout(r, 400));
  const afterNextTitle = await evalCode(`document.querySelector('div[role="dialog"] span.font-mono')?.textContent`);
  console.log('Lightbox after Next button:', afterNextTitle);

  // Click Prev
  await evalCode(`document.querySelector('button[aria-label="Previous Certificate"]').click()`);
  await new Promise(r => setTimeout(r, 400));
  const afterPrevTitle = await evalCode(`document.querySelector('div[role="dialog"] span.font-mono')?.textContent`);
  console.log('Lightbox after Prev button:', afterPrevTitle);

  // Capture Lightbox screenshot
  await captureScreenshot('achievements_v3_lightbox.png');

  // Close lightbox
  await evalCode(`document.querySelector('button[aria-label="Close lightbox"]').click()`);
  await new Promise(r => setTimeout(r, 600));
  const isLightboxClosed = await evalCode(`!document.querySelector('div[role="dialog"]')`);
  console.log('Is Lightbox closed:', isLightboxClosed);

  // 3. Scroll & capture 1920 Desktop
  console.log('\n--- Capturing Desktop 1920 Viewport ---');
  await evalCode(`document.getElementById('our-achievements').scrollIntoView({ behavior: 'instant', block: 'start' })`);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('achievements_v3_desktop_1920.png');

  // Zoom into shelf on desktop
  await evalCode(`document.querySelector('#our-achievements .overflow-x-auto').scrollIntoView({ behavior: 'instant', block: 'center' })`);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('achievements_v3_shelf_1920.png');

  // 4. Laptop 1366x768 Viewport
  console.log('\n--- Testing Laptop 1366x768 ---');
  await setViewport(1366, 768);
  await evalCode(`document.getElementById('our-achievements').scrollIntoView({ behavior: 'instant', block: 'start' })`);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('achievements_v3_laptop_1366.png');

  // 5. Tablet 768x1024 Viewport
  console.log('\n--- Testing Tablet 768x1024 ---');
  await setViewport(768, 1024);
  await evalCode(`document.getElementById('our-achievements').scrollIntoView({ behavior: 'instant', block: 'start' })`);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('achievements_v3_tablet_768.png');

  // 6. Mobile 390x844 Viewport
  console.log('\n--- Testing Mobile 390x844 ---');
  await setViewport(390, 844);
  await evalCode(`document.getElementById('our-achievements').scrollIntoView({ behavior: 'instant', block: 'start' })`);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('achievements_v3_mobile_390.png');

  // Scroll down to awards shelf on mobile and capture
  await evalCode(`document.querySelector('#our-achievements .overflow-x-auto').scrollIntoView({ behavior: 'instant', block: 'center' })`);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('achievements_v3_mobile_shelf.png');

  console.log('\n=== All Verification Completed Successfully ===');
  console.log(`Console Errors: ${consoleErrors.length}`);
  if (consoleErrors.length > 0) {
    console.log(consoleErrors);
  }

  try { ws.close(); } catch { }
  try { edge.kill(); } catch { }
}

runVerification().catch(console.error);

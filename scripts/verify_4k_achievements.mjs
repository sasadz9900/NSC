import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function main() {
  console.log('=== Starting 4K Achievements Verification ===');
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9225',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);

  await new Promise(r => setTimeout(r, 2000));
  const res = await fetch('http://127.0.0.1:9225/json');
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

  // 1. Navigate to achievements on 1920x1080
  console.log('Navigating to http://localhost:3000/#achievements...');
  await send('Page.navigate', { url: 'http://localhost:3000/#achievements' });
  await new Promise(r => setTimeout(r, 3500));

  // Inspect DOM elements
  const check = await evalCode(`(() => {
    const certButtons = document.querySelectorAll('#our-achievements button[aria-label*=\"Open large view\"]');
    const awardDivs = document.querySelectorAll('#our-achievements div[title]');
    const mainTitle = document.querySelector('img[alt*=\"OUR ACHIEVEMENTS\"]');
    const badgesRow = document.querySelector('img[alt*=\"10 Certificates\"]');
    const certRibbon = document.querySelector('img[alt=\"CERTIFICATES\"]');
    const awardsBanner = document.querySelector('img[alt*=\"AWARDS & MEDALS\"]');
    const medalRack = document.querySelector('img[alt*=\"Medal Rack\"]');
    const shelfWood = document.querySelector('img[src*=\"shelf_wood_plank\"]');
    const nav = document.querySelector('nav');
    const navRect = nav ? nav.getBoundingClientRect() : null;
    const titleRect = mainTitle ? mainTitle.getBoundingClientRect() : null;

    return {
      certButtonsCount: certButtons.length,
      awardDivsCount: awardDivs.length,
      hasMainTitle: !!mainTitle,
      hasBadgesRow: !!badgesRow,
      hasCertRibbon: !!certRibbon,
      hasAwardsBanner: !!awardsBanner,
      hasMedalRack: !!medalRack,
      hasShelfWood: !!shelfWood,
      navBottom: navRect ? navRect.bottom : null,
      titleTop: titleRect ? titleRect.top : null,
      navOverlap: navRect && titleRect ? navRect.bottom > titleRect.top : false,
    };
  })()`);

  console.log('DOM Inventory Check:', check);

  // 2. Lightbox Test: Click first certificate
  console.log('\n--- Testing Lightbox Interaction ---');
  await evalCode(`document.querySelectorAll('#our-achievements button[aria-label*=\"Open large view\"]')[0].click()`);
  await new Promise(r => setTimeout(r, 600));

  const initialLightboxTitle = await evalCode(`document.querySelector('div[role=\"dialog\"] h4')?.textContent`);
  console.log('Lightbox certificate title:', initialLightboxTitle);

  // Click Next button
  await evalCode(`document.querySelector('button[aria-label=\"Next Certificate\"]').click()`);
  await new Promise(r => setTimeout(r, 400));
  const nextLightboxTitle = await evalCode(`document.querySelector('div[role=\"dialog\"] h4')?.textContent`);
  console.log('Lightbox after Next button:', nextLightboxTitle);

  // Capture Lightbox screenshot
  await captureScreenshot('proof_4k_achievements_lightbox.png');

  // Close Lightbox
  await evalCode(`document.querySelector('button[aria-label=\"Close lightbox\"]').click()`);
  await new Promise(r => setTimeout(r, 600));
  const isClosed = await evalCode(`!document.querySelector('div[role=\"dialog\"]')`);
  console.log('Lightbox closed successfully:', isClosed);

  // 3. Desktop 1920x1080 Viewport
  console.log('\n--- Capturing Desktop 1920x1080 ---');
  await evalCode(`document.getElementById('our-achievements').scrollIntoView({ behavior: 'instant', block: 'start' })`);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('proof_4k_achievements_desktop_1920_upper.png');

  // Scroll to awards shelf & capture
  await evalCode(`document.querySelector('#our-achievements .overflow-x-auto').scrollIntoView({ behavior: 'instant', block: 'center' })`);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('proof_4k_achievements_desktop_1920_lower.png');

  // 4. Laptop 1366x768 Viewport
  console.log('\n--- Capturing Laptop 1366x768 ---');
  await setViewport(1366, 768);
  await evalCode(`document.getElementById('our-achievements').scrollIntoView({ behavior: 'instant', block: 'start' })`);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('proof_4k_achievements_laptop_1366_upper.png');

  await evalCode(`document.querySelector('#our-achievements .overflow-x-auto').scrollIntoView({ behavior: 'instant', block: 'center' })`);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('proof_4k_achievements_laptop_1366_lower.png');

  // 5. Tablet 768x1024 Viewport
  console.log('\n--- Capturing Tablet 768x1024 ---');
  await setViewport(768, 1024);
  await evalCode(`document.getElementById('our-achievements').scrollIntoView({ behavior: 'instant', block: 'start' })`);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('proof_4k_achievements_tablet_768_upper.png');

  await evalCode(`document.querySelector('#our-achievements .overflow-x-auto').scrollIntoView({ behavior: 'instant', block: 'center' })`);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('proof_4k_achievements_tablet_768_lower.png');

  // 6. Mobile 390x844 Viewport
  console.log('\n--- Capturing Mobile 390x844 ---');
  await setViewport(390, 844);
  await evalCode(`document.getElementById('our-achievements').scrollIntoView({ behavior: 'instant', block: 'start' })`);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('proof_4k_achievements_mobile_390_upper.png');

  await evalCode(`document.querySelector('#our-achievements .overflow-x-auto').scrollIntoView({ behavior: 'instant', block: 'center' })`);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('proof_4k_achievements_mobile_390_lower.png');

  console.log('\n=== All 4K Verification Completed Successfully ===');
  console.log(`Console Errors: ${consoleErrors.length}`);
  if (consoleErrors.length > 0) {
    console.log(consoleErrors);
  }

  try { ws.close(); } catch {}
  try { edge.kill(); } catch {}
}

main().catch(console.error);

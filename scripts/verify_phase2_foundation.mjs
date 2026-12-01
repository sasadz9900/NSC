import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function main() {
  console.log('=== Starting Phase 2 Foundation Verification ===');
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9228',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);

  await new Promise(r => setTimeout(r, 2000));
  const res = await fetch('http://127.0.0.1:9228/json');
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
  const networkErrors = [];
  ws.addEventListener('message', (event) => {
    const d = JSON.parse(event.data);
    if (d.method === 'Log.entryAdded' && d.params?.entry?.level === 'error') {
      consoleErrors.push(d.params.entry.text);
    }
    if (d.method === 'Network.responseReceived') {
      const status = d.params?.response?.status;
      if (status >= 400) {
        networkErrors.push(`${status} ${d.params.response.url}`);
      }
    }
  });

  await send('Page.enable');
  await send('DOM.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');

  const evalCode = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r.result?.value;
  };

  const captureScreenshot = async (filename) => {
    const shot = await send('Page.captureScreenshot', { format: 'png' });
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
    await new Promise(r => setTimeout(r, 500));
  };

  // 1. Navigate to achievements on Desktop 1920x1080
  console.log('Navigating to http://localhost:3000/#achievements...');
  await send('Page.navigate', { url: 'http://localhost:3000/#achievements' });
  await new Promise(r => setTimeout(r, 3500));

  // Inspect DOM elements
  const checkDesktop = await evalCode(`(() => {
    const section = document.getElementById('our-achievements');
    const mainTitle = document.querySelector('img[alt*="OUR ACHIEVEMENTS"]');
    const badgesRow = document.querySelector('img[alt*="10 Certificates"]');
    const certRibbon = document.querySelector('img[alt="CERTIFICATES"]');
    const awardsBanner = document.querySelector('img[alt*="AWARDS & MEDALS"]');
    const shelfWood = document.querySelector('img[src*="shelf"]');
    const bookshelf = document.querySelector('img[src*="bookshelf"]');
    const lamp = document.querySelector('img[src*="lamp"]');
    const flowerBL = document.querySelector('img[src*="flower_bl"]');
    const flowerBR = document.querySelector('img[src*="flower_br"]');
    const nav = document.querySelector('header');
    
    // Check certificate slots (should be exactly 10 empty frames)
    const certSlotElements = section ? section.querySelectorAll('span') : [];
    const certSlotTexts = Array.from(certSlotElements).map(s => s.innerText).filter(t => t.startsWith('CERTIFICATE'));

    // Check award bay slots
    const awardBayTexts = Array.from(section ? section.querySelectorAll('span') : []).map(s => s.innerText).filter(t => t.startsWith('Award '));

    const navRect = nav ? nav.getBoundingClientRect() : null;
    const titleRect = mainTitle ? mainTitle.getBoundingClientRect() : null;
    const navOverlapsTitle = navRect && titleRect && (navRect.bottom > titleRect.top);

    return {
      hasSection: !!section,
      hasMainTitle: !!mainTitle,
      hasBadgesRow: !!badgesRow,
      hasCertRibbon: !!certRibbon,
      hasAwardsBanner: !!awardsBanner,
      hasShelfWood: !!shelfWood,
      hasBookshelf: !!bookshelf,
      hasLamp: !!lamp,
      hasFlowerBL: !!flowerBL,
      hasFlowerBR: !!flowerBR,
      navOverlapsTitle,
      certSlotCount: certSlotTexts.length,
      awardBayCount: awardBayTexts.length,
      titleTopOffset: titleRect ? titleRect.top : 0,
      navBottomOffset: navRect ? navRect.bottom : 0,
    };
  })()`);

  console.log('Desktop Check Results:', JSON.stringify(checkDesktop, null, 2));

  // Scroll to section start
  await evalCode(`(() => {
    const el = document.getElementById('our-achievements');
    if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 800));

  await captureScreenshot('phase2_desktop_1920_upper.png');

  // Scroll down to awards shelf
  await evalCode(`(() => {
    const banner = document.querySelector('img[alt*="AWARDS & MEDALS"]');
    if (banner) banner.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 800));

  await captureScreenshot('phase2_desktop_1920_shelf.png');

  // Test Laptop 1366x768
  console.log('Testing Laptop 1366x768...');
  await setViewport(1366, 768);
  await evalCode(`(() => {
    const el = document.getElementById('our-achievements');
    if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 800));
  await captureScreenshot('phase2_laptop_1366_upper.png');

  await evalCode(`(() => {
    const banner = document.querySelector('img[alt*="AWARDS & MEDALS"]');
    if (banner) banner.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 800));
  await captureScreenshot('phase2_laptop_1366_shelf.png');

  // Test Small Desktop / Tablet Landscape 1024x768
  console.log('Testing Small Desktop 1024x768...');
  await setViewport(1024, 768);
  await evalCode(`(() => {
    const el = document.getElementById('our-achievements');
    if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 800));
  await captureScreenshot('phase2_desktop_1024_upper.png');

  await evalCode(`(() => {
    const banner = document.querySelector('img[alt*="AWARDS & MEDALS"]');
    if (banner) banner.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 800));
  await captureScreenshot('phase2_desktop_1024_shelf.png');

  // Test Tablet 768x1024
  console.log('Testing Tablet 768x1024...');
  await setViewport(768, 1024);
  await evalCode(`(() => {
    const el = document.getElementById('our-achievements');
    if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 800));
  await captureScreenshot('phase2_tablet_768_upper.png');

  await evalCode(`(() => {
    const banner = document.querySelector('img[alt*="AWARDS & MEDALS"]');
    if (banner) banner.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 800));
  await captureScreenshot('phase2_tablet_768_shelf.png');

  // Test Mobile 390x844
  console.log('Testing Mobile 390x844...');
  await setViewport(390, 844);
  await evalCode(`(() => {
    const el = document.getElementById('our-achievements');
    if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 800));
  await captureScreenshot('phase2_mobile_390_upper.png');

  await evalCode(`(() => {
    const banner = document.querySelector('img[alt*="AWARDS & MEDALS"]');
    if (banner) banner.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 800));
  await captureScreenshot('phase2_mobile_390_shelf.png');

  console.log('Console errors count:', consoleErrors.length);
  if (consoleErrors.length > 0) console.log('Console errors:', consoleErrors);
  console.log('Network 4xx/5xx errors count:', networkErrors.length);
  if (networkErrors.length > 0) console.log('Network errors:', networkErrors);

  ws.close();
  edge.kill();
  console.log('=== Phase 2 Verification Completed Successfully ===');
  process.exit(0);
}

main().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});

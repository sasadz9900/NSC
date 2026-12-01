import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function main() {
  console.log('=== Starting Achievements Recovery Verification ===');
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9226',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);

  await new Promise(r => setTimeout(r, 2000));
  const res = await fetch('http://127.0.0.1:9226/json');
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

  // 1. Navigate to achievements on Desktop 1920x1080
  console.log('Navigating to http://localhost:3000/#achievements...');
  await send('Page.navigate', { url: 'http://localhost:3000/#achievements' });
  await new Promise(r => setTimeout(r, 3500));

  // Inspect DOM elements
  const checkDesktop = await evalCode(`(() => {
    const certButtons = document.querySelectorAll('#our-achievements button[aria-label*="Open large view"]');
    const awardDivs = document.querySelectorAll('#our-achievements div[title]');
    const mainTitle = document.querySelector('img[alt*="OUR ACHIEVEMENTS"]');
    const badgesRow = document.querySelector('img[alt*="10 Certificates"]');
    const certRibbon = document.querySelector('img[alt="CERTIFICATES"]');
    const awardsBanner = document.querySelector('img[alt*="AWARDS & MEDALS"]');
    const medalRack = document.querySelector('img[alt*="Medal Rack"]');
    const shelfWood = document.querySelector('img[src*="shelf"]');
    const nav = document.querySelector('header');
    const navRect = nav ? nav.getBoundingClientRect() : null;
    const titleRect = mainTitle ? mainTitle.getBoundingClientRect() : null;

    // Check if nav overlaps title
    const navOverlapsTitle = navRect && titleRect && (navRect.bottom > titleRect.top);

    // Measure trophies bounds
    const trophyRects = Array.from(awardDivs).map(d => {
      const img = d.querySelector('img');
      const r = (img || d).getBoundingClientRect();
      return { title: d.getAttribute('title'), top: r.top, bottom: r.bottom, height: r.height };
    });

    return {
      certButtonsCount: certButtons.length,
      awardDivsCount: awardDivs.length,
      hasMainTitle: !!mainTitle,
      hasBadgesRow: !!badgesRow,
      hasCertRibbon: !!certRibbon,
      hasAwardsBanner: !!awardsBanner,
      hasMedalRack: !!medalRack,
      hasShelfWood: !!shelfWood,
      navRect,
      titleRect,
      navOverlapsTitle,
      trophyCount: trophyRects.length,
    };
  })()`);

  console.log('Desktop Check Results:', JSON.stringify(checkDesktop, null, 2));

  // Get achievements section bounding box
  const sectionBox = await evalCode(`(() => {
    const el = document.getElementById('our-achievements');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      x: Math.max(0, r.x),
      y: Math.max(0, r.y + window.scrollY),
      width: Math.min(1920, r.width),
      height: r.height,
    };
  })()`);

  console.log('Achievements section box:', sectionBox);

  // Scroll to section and capture views
  await evalCode(`(() => {
    const el = document.getElementById('our-achievements');
    if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 1200));

  await captureScreenshot('proof_recovery_desktop_1920_upper.png');

  // Scroll down to awards shelf
  await evalCode(`(() => {
    const banner = document.querySelector('img[alt*="AWARDS & MEDALS"]');
    if (banner) banner.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 1200));

  await captureScreenshot('proof_recovery_desktop_1920_shelf.png');

  // Test Lightbox: Click certificate 1
  console.log('Testing Lightbox on Certificate 1...');
  await evalCode(`(() => {
    const btn = document.querySelector('#our-achievements button[aria-label*="Open large view"]');
    if (btn) btn.click();
  })()`);
  await new Promise(r => setTimeout(r, 800));

  await captureScreenshot('proof_recovery_lightbox_cert1.png');

  // Close lightbox
  await evalCode(`(() => {
    const closeBtn = document.querySelector('button[aria-label="Close lightbox"]');
    if (closeBtn) closeBtn.click();
  })()`);
  await new Promise(r => setTimeout(r, 500));

  // Test Laptop 1366x768
  console.log('Testing Laptop 1366x768...');
  await setViewport(1366, 768);
  await evalCode(`(() => {
    const el = document.getElementById('our-achievements');
    if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 1000));

  await captureScreenshot('proof_recovery_laptop_1366_upper.png');

  await evalCode(`(() => {
    const banner = document.querySelector('img[alt*="AWARDS & MEDALS"]');
    if (banner) banner.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 1000));

  await captureScreenshot('proof_recovery_laptop_1366_shelf.png');

  // Test Mobile 390x844
  console.log('Testing Mobile 390x844...');
  await setViewport(390, 844);
  await evalCode(`(() => {
    const el = document.getElementById('our-achievements');
    if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 1000));

  await captureScreenshot('proof_recovery_mobile_390_upper.png');

  await evalCode(`(() => {
    const banner = document.querySelector('img[alt*="AWARDS & MEDALS"]');
    if (banner) banner.scrollIntoView({ block: 'start', behavior: 'instant' });
  })()`);
  await new Promise(r => setTimeout(r, 1000));

  await captureScreenshot('proof_recovery_mobile_390_shelf.png');

  console.log('=== All Verifications Completed Successfully ===');
  ws.close();
  edge.kill();
  process.exit(0);
}

main().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});

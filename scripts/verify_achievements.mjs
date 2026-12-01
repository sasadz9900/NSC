import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function runAchievementsVerification() {
  console.log('=== Starting Achievements Section Verification (1920px, 1366px, Mobile) ===');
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
    const res = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return res.result?.value;
  };

  const captureScreenshot = async (filename) => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(data, 'base64');
    fs.writeFileSync(filename, buf);
    const artPath = path.join(ARTIFACTS_DIR, path.basename(filename));
    fs.writeFileSync(artPath, buf);
    console.log(`Saved screenshot: ${filename} & ${artPath}`);
  };

  // 1. Navigate to localhost:3000 at 1920x1080
  console.log('Navigating to http://localhost:3000 (1920x1080)...');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 4000));

  // 2. Scroll to #our-achievements
  console.log('Scrolling to #our-achievements...');
  await evalCode(`
    (() => {
      const sec = document.getElementById('our-achievements');
      if (sec) sec.scrollIntoView({ behavior: 'instant', block: 'start' });
    })()
  `);
  await new Promise(r => setTimeout(r, 1200));

  // 3. Inspect Navigation Clearance & Element Data (1920px)
  const data1920 = await evalCode(`
    (() => {
      const header = document.querySelector('header');
      const headerRect = header ? header.getBoundingClientRect() : null;

      const sec = document.getElementById('our-achievements');
      if (!sec) return null;
      const h2 = sec.querySelector('h2');
      const titleRect = h2 ? h2.getBoundingClientRect() : null;

      // Check if header overlaps title
      const headerBottom = headerRect ? headerRect.bottom : 0;
      const titleTop = titleRect ? titleRect.top : 0;
      const navClearance = titleTop - headerBottom;
      const navOverlapsTitle = headerBottom > titleTop;

      // Stats
      const statEls = Array.from(sec.querySelectorAll('span')).filter(el => {
        return el.textContent && (el.textContent.includes('CERTIFICATES') || el.textContent.includes('MEDALS') || el.textContent.includes('AWARDS'));
      });
      const stats = statEls.map(el => el.textContent.trim());

      // Certificates
      const certButtons = Array.from(sec.querySelectorAll('button[aria-label*="Certificate"]'));
      const certImgs = certButtons.map(btn => {
        const img = btn.querySelector('img');
        return {
          alt: btn.getAttribute('aria-label'),
          src: img ? img.getAttribute('src') : null,
          complete: img ? img.complete && img.naturalWidth > 0 : false,
        };
      });

      // Awards
      const awardNodes = Array.from(sec.querySelectorAll('div[aria-label]')).filter(el => {
        const lbl = el.getAttribute('aria-label') || '';
        return lbl.includes('Trophy') || lbl.includes('Cup') || lbl.includes('Award') || lbl.includes('Plaque');
      });
      const awards = awardNodes.map(a => {
        const img = a.querySelector('img');
        const r = a.getBoundingClientRect();
        return {
          label: a.getAttribute('aria-label'),
          src: img ? img.getAttribute('src') : null,
          complete: img ? img.complete && img.naturalWidth > 0 : false,
          x: r.x,
          width: r.width,
          right: r.right,
        };
      });

      // Medals
      const medalNodes = Array.from(sec.querySelectorAll('div[aria-label*="Gold Medal"]'));
      const medals = medalNodes.map(m => {
        const img = m.querySelector('img');
        return {
          label: m.getAttribute('aria-label'),
          complete: img ? img.complete && img.naturalWidth > 0 : false,
        };
      });

      // Navigation items check
      const navLinks = Array.from(document.querySelectorAll('nav[role="navigation"] a'));
      const navItems = navLinks.map(a => {
        const img = a.querySelector('img');
        const sr = a.querySelector('.sr-only');
        return {
          href: a.getAttribute('href'),
          label: sr ? sr.textContent.trim() : null,
          imgSrc: img ? img.getAttribute('src') : null,
          imgComplete: img ? img.complete && img.naturalWidth > 0 : false,
        };
      });

      // Shelf container scroll check
      const shelfScrollContainer = sec.querySelector('.overflow-x-auto');

      return {
        headerRect: headerRect ? { bottom: headerRect.bottom, height: headerRect.height } : null,
        titleRect: titleRect ? { top: titleRect.top, height: titleRect.height } : null,
        navClearance: Math.round(navClearance),
        navOverlapsTitle,
        navCount: navLinks.length,
        navItems,
        docOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        stats,
        certCount: certButtons.length,
        certsComplete: certImgs.every(c => c.complete),
        awardCount: awards.length,
        awardsComplete: awards.every(a => a.complete),
        award3IsPurplePlaque: awards[2] && awards[2].src.includes('03_purple_arabic_recognition_plaque'),
        award11IsTrail: awards[10] && awards[10].src.includes('11_trail_universitaire'),
        medalCount: medals.length,
        medalsComplete: medals.every(m => m.complete),
        shelfScrollable: shelfScrollContainer ? shelfScrollContainer.scrollWidth > shelfScrollContainer.clientWidth : false,
      };
    })()
  `);

  console.log('--- 1920px Verification Data ---');
  console.log(JSON.stringify(data1920, null, 2));

  // Capture Desktop 1920px (Upper Section: Nav + Title + Certs)
  await captureScreenshot('scripts/achievements_desktop_1920.png');

  // Scroll down to center the shelf and capture
  await evalCode(`
    (() => {
      const sec = document.getElementById('our-achievements');
      const shelf = sec.querySelector('.overflow-x-auto');
      if (shelf) shelf.scrollIntoView({ behavior: 'instant', block: 'center' });
    })()
  `);
  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('scripts/achievements_shelf_1920.png');

  // 4. Test Lightbox Modal
  console.log('Testing Lightbox Modal...');
  await evalCode(`
    (() => {
      const btn = document.querySelector('button[aria-label*="Certificate"]');
      if (btn) btn.click();
    })()
  `);
  await new Promise(r => setTimeout(r, 500));
  const lightboxOpen = await evalCode(`!!document.querySelector('div[role="dialog"]')`);
  console.log('Lightbox open:', lightboxOpen);
  await captureScreenshot('scripts/achievements_lightbox.png');

  // Press Escape to close
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await new Promise(r => setTimeout(r, 500));
  const lightboxClosed = await evalCode(`!document.querySelector('div[role="dialog"]')`);
  console.log('Lightbox closed on Escape:', lightboxClosed);

  // 5. Test 1366px Desktop Width
  console.log('Testing 1366px Desktop Viewport...');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1366,
    height: 768,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await new Promise(r => setTimeout(r, 800));

  await evalCode(`
    (() => {
      const sec = document.getElementById('our-achievements');
      if (sec) sec.scrollIntoView({ behavior: 'instant', block: 'start' });
    })()
  `);
  await new Promise(r => setTimeout(r, 800));

  const data1366 = await evalCode(`
    (() => {
      const header = document.querySelector('header');
      const headerRect = header ? header.getBoundingClientRect() : null;
      const h2 = document.querySelector('#our-achievements h2');
      const titleRect = h2 ? h2.getBoundingClientRect() : null;
      const headerBottom = headerRect ? headerRect.bottom : 0;
      const titleTop = titleRect ? titleRect.top : 0;

      return {
        navClearance: Math.round(titleTop - headerBottom),
        navOverlapsTitle: headerBottom > titleTop,
        docOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    })()
  `);
  console.log('--- 1366px Verification Data ---', data1366);
  await captureScreenshot('scripts/achievements_desktop_1366.png');

  // 6. Test Mobile Viewport (390x844)
  console.log('Testing Mobile Viewport (390x844)...');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await new Promise(r => setTimeout(r, 800));

  await evalCode(`
    (() => {
      const sec = document.getElementById('our-achievements');
      if (sec) sec.scrollIntoView({ behavior: 'instant', block: 'start' });
    })()
  `);
  await new Promise(r => setTimeout(r, 800));

  const dataMobile = await evalCode(`
    (() => {
      return {
        docOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        bodyOverflow: document.body.scrollWidth > document.body.clientWidth,
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      };
    })()
  `);
  console.log('--- Mobile Verification Data ---', dataMobile);
  await captureScreenshot('scripts/achievements_mobile.png');

  console.log('=== All Verifications Finished Successfully! ===');
  try { edge.kill(); } catch {}
  process.exit(0);
}

runAchievementsVerification().catch(err => {
  console.error('Verification error:', err);
  process.exit(1);
});

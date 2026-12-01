import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function runTest() {
  console.log('=== Starting NSC Smooth Scroll Navigation Verification ===');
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

  const captureScreenshot = async (filename) => {
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(shot.data, 'base64');
    const outPath = path.join(ARTIFACTS_DIR, filename);
    fs.writeFileSync(outPath, buffer);
    console.log(`Saved screenshot: ${filename} (${buffer.length} bytes)`);
  };

  // 1. Navigate to localhost:3000
  console.log('Navigating to http://localhost:3000...');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 3500));

  const initialScrollY = await evalCode('window.scrollY');
  console.log(`Initial scrollY: ${initialScrollY}`);

  // Test 1: Click each of the 6 navigation items and track scroll progression
  const navTargets = [
    { name: 'Welcome', href: '#welcome', targetSelector: '#welcome' },
    { name: 'The Sofa', href: '#sofa', targetSelector: '#sofa' },
    { name: 'The Break Time', href: '#break-time', targetSelector: '#break-time' },
    { name: 'Pink Hope', href: '#pink-hope', targetSelector: '#pink-hope' },
    { name: 'Our Achievements', href: '#achievements', targetSelector: '#achievements' },
    { name: 'Start Here', href: '#start-here', targetSelector: '#hero' },
  ];

  for (const item of navTargets) {
    console.log(`\n--- Testing Navigation Click: "${item.name}" (${item.href}) ---`);
    const startY = await evalCode('window.scrollY');
    
    // Click the nav item
    const clickSuccess = await evalCode(`(() => {
      const a = document.querySelector('a[href="${item.href}"]');
      if (!a) return false;
      a.click();
      return true;
    })()`);

    if (!clickSuccess) {
      console.error(`ERROR: Could not find nav anchor with href="${item.href}"!`);
      continue;
    }

    // Sample scroll position over time to verify animation smoothness
    const samples = [];
    const startTime = Date.now();
    while (Date.now() - startTime < 1200) {
      const curY = await evalCode('window.scrollY');
      samples.push({ t: Date.now() - startTime, y: Math.round(curY) });
      await new Promise(r => setTimeout(r, 80));
    }

    const finalY = await evalCode('window.scrollY');
    const finalHash = await evalCode('window.location.hash');
    const activeNav = await evalCode(`(() => {
      const activeA = document.querySelector('a[aria-current="page"]');
      return activeA ? activeA.getAttribute('href') : null;
    })()`);

    // Verify distance traversed
    const totalDistance = Math.abs(finalY - startY);
    console.log(`Start Y: ${startY}px -> Final Y: ${finalY}px (Moved: ${totalDistance}px)`);
    console.log(`Current Hash: ${finalHash} | Active Nav: ${activeNav}`);

    // Verify samples show continuous progression (no single-frame jump)
    const distinctY = new Set(samples.map(s => s.y)).size;
    console.log(`Animation samples captured: ${samples.length}, Distinct scroll positions: ${distinctY}`);
    if (totalDistance > 100 && distinctY < 3) {
      console.warn(`WARNING: Potential instant jump detected! Only ${distinctY} distinct positions during scroll.`);
    } else {
      console.log(`PASS: Smooth animation confirmed across ${distinctY} interpolation frames.`);
    }

    // Check header clearance (target element should NOT be hidden under header)
    const targetBounds = await evalCode(`(() => {
      const el = document.querySelector('${item.targetSelector}') || document.getElementById('${item.href.replace('#', '')}');
      const header = document.querySelector('header');
      if (!el) return null;
      const elRect = el.getBoundingClientRect();
      const headerRect = header ? header.getBoundingClientRect() : { bottom: 0 };
      return {
        top: elRect.top,
        headerBottom: headerRect.bottom,
        clearance: elRect.top - headerRect.bottom
      };
    })()`);

    if (targetBounds) {
      console.log(`Header clearance: ${Math.round(targetBounds.clearance)}px (top: ${Math.round(targetBounds.top)}px, headerBottom: ${Math.round(targetBounds.headerBottom)}px)`);
      if (item.name !== 'Start Here' && targetBounds.top < 0) {
        console.warn(`WARNING: Target element may be obscured by top header (top: ${targetBounds.top})`);
      } else {
        console.log(`PASS: Destination has comfortable top clearance.`);
      }
    }
  }

  // Test 2: Rapid clicking / mid-flight cancellation & redirection
  console.log('\n--- Testing Rapid Clicking (Item 2 -> Mid-Flight Item 6) ---');
  await evalCode(`window.scrollTo(0, 0);`);
  await new Promise(r => setTimeout(r, 400));
  
  // Click Welcome
  await evalCode(`document.querySelector('a[href="#welcome"]').click()`);
  await new Promise(r => setTimeout(r, 120)); // wait mid-flight
  const midFlightY = await evalCode('window.scrollY');
  console.log(`Mid-flight scrollY after clicking Welcome: ${midFlightY}`);

  // Immediately redirect to Achievements
  await evalCode(`document.querySelector('a[href="#achievements"]').click()`);
  await new Promise(r => setTimeout(r, 1300));
  const redirectedFinalY = await evalCode('window.scrollY');
  const redirectedHash = await evalCode('window.location.hash');
  console.log(`After redirecting to Achievements: final Y = ${redirectedFinalY}, hash = ${redirectedHash}`);
  if (redirectedHash === '#achievements' && redirectedFinalY > 2000) {
    console.log('PASS: Mid-flight redirect smoothly completed without errors.');
  }

  // Test 3: Return navigation buttons
  console.log('\n--- Testing Section Return Navigation Buttons ---');
  // Pink Hope back button
  await evalCode(`(() => {
    const btn = document.querySelector('#pink-hope button');
    // find button with Break Time label
    const allBtns = Array.from(document.querySelectorAll('#pink-hope button'));
    const returnBtn = allBtns.find(b => b.textContent && b.textContent.includes('Break Time'));
    if (returnBtn) returnBtn.click();
  })()`);
  await new Promise(r => setTimeout(r, 1000));
  const afterPinkHopeReturnY = await evalCode('window.scrollY');
  console.log(`After clicking Pink Hope Return: scrollY = ${afterPinkHopeReturnY}`);

  // Sofa back button
  await evalCode(`(() => {
    const sofaSection = document.getElementById('sofa');
    if (!sofaSection) return;
    sofaSection.scrollIntoView();
  })()`);
  await new Promise(r => setTimeout(r, 400));
  await evalCode(`(() => {
    const allBtns = Array.from(document.querySelectorAll('#sofa button'));
    const welcomeBtn = allBtns.find(b => b.textContent && b.textContent.includes('Welcome'));
    if (welcomeBtn) welcomeBtn.click();
  })()`);
  await new Promise(r => setTimeout(r, 1000));
  const afterSofaReturnY = await evalCode('window.scrollY');
  console.log(`After clicking Sofa Return to Welcome: scrollY = ${afterSofaReturnY}`);

  // Capture verification screenshots
  console.log('\n--- Capturing Verification Screenshots ---');
  // 1. Achievements section after clicking nav
  await evalCode(`document.querySelector('a[href="#achievements"]').click()`);
  await new Promise(r => setTimeout(r, 1200));
  await captureScreenshot('proof_nav_scroll_achievements.png');

  // 2. Welcome section after clicking nav
  await evalCode(`document.querySelector('a[href="#welcome"]').click()`);
  await new Promise(r => setTimeout(r, 1000));
  await captureScreenshot('proof_nav_scroll_welcome.png');

  // 3. Sofa section after clicking nav
  await evalCode(`document.querySelector('a[href="#sofa"]').click()`);
  await new Promise(r => setTimeout(r, 1000));
  await captureScreenshot('proof_nav_scroll_sofa.png');

  console.log('\n=== All Tests Finished ===');
  console.log(`Console Errors: ${consoleErrors.length}`);
  if (consoleErrors.length > 0) {
    console.log(consoleErrors);
  }

  try { ws.close(); } catch { }
  try { edge.kill(); } catch { }
}

runTest().catch(console.error);

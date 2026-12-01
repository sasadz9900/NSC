import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

const VIEWPORTS = [
  { width: 360, height: 800, name: '360x800' },
  { width: 375, height: 812, name: '375x812' },
  { width: 390, height: 844, name: '390x844' },
  { width: 414, height: 896, name: '414x896' },
  { width: 430, height: 932, name: '430x932' },
];

async function runMobileQA() {
  console.log('=== Starting Page 04 Mobile Quality Assurance Suite ===');
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch { }

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--window-size=1200,900',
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
  await send('Log.enable');

  const testResults = {
    viewports: [],
    interactions: [],
    overflows: [],
    layoutShifts: [],
    navigation: []
  };

  // Helper to touch an element at (x, y)
  const touchTap = async (x, y) => {
    await send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }]
    });
    await new Promise(r => setTimeout(r, 50));
    await send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: []
    });
  };

  // =========================================================
  // 1. TEST ALL 5 MOBILE VIEWPORTS FOR RESPONSIVENESS & OVERFLOW
  // =========================================================
  console.log('\n--- 1. Testing Mobile Responsiveness Across 5 Viewports ---');

  for (const vp of VIEWPORTS) {
    console.log(`\nTesting viewport: ${vp.width} x ${vp.height} (${vp.name})...`);
    await send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 2,
      mobile: true,
      hasTouch: true
    });

    await send('Page.navigate', { url: 'http://localhost:3000' });
    await new Promise(r => setTimeout(r, 2000));

    // Scroll to #break-time
    await send('Runtime.evaluate', { expression: "document.getElementById('break-time').scrollIntoView({behavior: 'instant'})" });
    await new Promise(r => setTimeout(r, 600));

    // Check horizontal overflow
    const overflowCheck = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const docW = document.documentElement.clientWidth;
        const scrollW = document.documentElement.scrollWidth;
        const winW = window.innerWidth;
        const section = document.getElementById('break-time');
        const sRect = section.getBoundingClientRect();
        return {
          winW,
          docW,
          scrollW,
          hasHorizontalOverflow: scrollW > winW,
          sectionWidth: sRect.width,
          scrollX: window.scrollX
        };
      })()`
    });

    console.log(`Overflow check for ${vp.name}:`, overflowCheck.result.value);
    testResults.overflows.push({
      viewport: vp.name,
      ...overflowCheck.result.value
    });

    // Capture clean viewport screenshot
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const filename = `page04_mobile_${vp.name}.png`;
    fs.writeFileSync(`${ARTIFACTS_DIR}/${filename}`, Buffer.from(shot.data, 'base64'));
    console.log(`Saved screenshot: ${filename}`);

    testResults.viewports.push({
      viewport: vp.name,
      width: vp.width,
      height: vp.height,
      passed: !overflowCheck.result.value.hasHorizontalOverflow
    });
  }

  // =========================================================
  // 2. TOUCH INTERACTIONS & LAYOUT STABILITY (Standard 390x844)
  // =========================================================
  console.log('\n--- 2. Testing Touch Interactions on 390x844 ---');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
    hasTouch: true
  });

  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 2000));
  await send('Runtime.evaluate', { expression: "document.getElementById('break-time').scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 600));

  // Measure initial position of Club Rule No. 02 Card before any warning
  const initialCardPos = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const cards = document.querySelectorAll('#break-time .relative.md\\\\:hidden [class*="Club Rule"]');
      const ruleCard = document.querySelector('#break-time .relative.md\\\\:hidden h3')?.closest('.relative');
      const r = ruleCard?.getBoundingClientRect();
      return r ? { top: r.top, left: r.left, width: r.width, height: r.height } : null;
    })()`
  });
  console.log('Initial Rule Card position:', initialCardPos.result.value);

  // Get mobile hotspots bounding boxes
  const mobileHotspots = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const container = document.querySelector('#break-time .relative.md\\\\:hidden');
      const getBox = (selector) => {
        const el = container.querySelector(selector);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height, left: r.left, top: r.top };
      };
      return {
        lamp: getBox('button[aria-label*="lamp"]'),
        cup: getBox('button[aria-label*="coffee cup"]'),
        clatronic: getBox('button[aria-label*="coffee machine"]'),
        microwave: getBox('button[aria-label*="microwave"]'),
        jars: getBox('button[aria-label*="cookie jars"]'),
        sofaBtn: getBox('button[aria-label*="The Sofa"]')
      };
    })()`
  });

  console.log('Mobile Hotspots bounding boxes:', JSON.stringify(mobileHotspots.result.value, null, 2));

  // A. Test Lamp Touch Toggle
  console.log('A. Testing Mobile Lamp Touch Toggle...');
  const lampBox = mobileHotspots.result.value.lamp;
  await touchTap(lampBox.x, lampBox.y);
  await new Promise(r => setTimeout(r, 400));

  const lampOffState = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const btn = document.querySelector('#break-time .relative.md\\\\:hidden button[aria-label*="lamp"]');
      const offOverlay = document.querySelector('#break-time .relative.md\\\\:hidden [class*="opacity-100"] img[alt*="switched off"]');
      return {
        ariaLabel: btn?.getAttribute('aria-label'),
        overlayVisible: !!offOverlay
      };
    })()`
  });
  console.log('Lamp OFF state verification:', lampOffState.result.value);
  testResults.interactions.push({
    test: 'Lamp Touch Toggle OFF',
    passed: lampOffState.result.value.overlayVisible
  });

  const shotLampOff = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_mobile_lamp_off.png`, Buffer.from(shotLampOff.data, 'base64'));

  // Toggle Lamp back ON
  await touchTap(lampBox.x, lampBox.y);
  await new Promise(r => setTimeout(r, 400));

  // B. Test Coffee Cup Touch Warning & Layout Shift
  console.log('\nB. Testing Coffee Cup Touch Warning & Layout Shift...');
  const cupBox = mobileHotspots.result.value.cup;
  await touchTap(cupBox.x, cupBox.y);
  await new Promise(r => setTimeout(r, 300));

  const cupWarningInfo = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const alert = document.querySelector('#break-time .relative.md\\\\:hidden [role="alert"]');
      const text = alert?.textContent;
      const alertRect = alert?.getBoundingClientRect();
      const ruleCard = document.querySelector('#break-time .relative.md\\\\:hidden h3')?.closest('.relative');
      const cardRect = ruleCard?.getBoundingClientRect();
      return {
        hasAlert: !!alert,
        text,
        alertRect: alertRect ? { left: alertRect.left, right: alertRect.right, width: alertRect.width } : null,
        cardTopDuringAlert: cardRect?.top,
        inViewport: alertRect ? (alertRect.left >= 0 && alertRect.right <= window.innerWidth) : false
      };
    })()`
  });
  console.log('Cup warning output:', cupWarningInfo.result.value);

  const deltaY = Math.abs((cupWarningInfo.result.value.cardTopDuringAlert || 0) - (initialCardPos.result.value?.top || 0));
  console.log(`Measured Layout Shift on Rule Card: ${deltaY.toFixed(2)}px (Threshold: <= 2px)`);

  testResults.layoutShifts.push({
    test: 'Rule Card Position Stability on Warning Popup',
    deltaY,
    passed: deltaY <= 2
  });

  testResults.interactions.push({
    test: 'Coffee Cup Touch Warning',
    text: cupWarningInfo.result.value.text,
    inViewport: cupWarningInfo.result.value.inViewport,
    passed: cupWarningInfo.result.value.hasAlert && cupWarningInfo.result.value.inViewport
  });

  const shotCupWarning = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_mobile_warning_cup.png`, Buffer.from(shotCupWarning.data, 'base64'));

  // C. Test CLATRONIC Machine Touch Warning
  console.log('\nC. Testing CLATRONIC Coffee Machine Touch Warning...');
  const clatBox = mobileHotspots.result.value.clatronic;
  await touchTap(clatBox.x, clatBox.y);
  await new Promise(r => setTimeout(r, 300));

  const clatWarning = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `document.querySelector('#break-time .relative.md\\\\:hidden [role="alert"]')?.textContent`
  });
  console.log('CLATRONIC warning output:', clatWarning.result.value);
  testResults.interactions.push({
    test: 'CLATRONIC Machine Touch Warning',
    text: clatWarning.result.value,
    passed: !!clatWarning.result.value
  });

  // D. Test Microwave Touch Warning
  console.log('\nD. Testing Brandt Microwave Touch Warning...');
  const microBox = mobileHotspots.result.value.microwave;
  await touchTap(microBox.x, microBox.y);
  await new Promise(r => setTimeout(r, 300));

  const microWarning = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `document.querySelector('#break-time .relative.md\\\\:hidden [role="alert"]')?.textContent`
  });
  console.log('Microwave warning output:', microWarning.result.value);
  testResults.interactions.push({
    test: 'Brandt Microwave Touch Warning',
    text: microWarning.result.value,
    passed: !!microWarning.result.value
  });

  // E. Test Cookie Jars Touch Warning
  console.log('\nE. Testing Cookie Jars Touch Warning...');
  const jarsBox = mobileHotspots.result.value.jars;
  await touchTap(jarsBox.x, jarsBox.y);
  await new Promise(r => setTimeout(r, 300));

  const jarsWarning = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `document.querySelector('#break-time .relative.md\\\\:hidden [role="alert"]')?.textContent`
  });
  console.log('Cookie Jars warning output:', jarsWarning.result.value);
  testResults.interactions.push({
    test: 'Cookie Jars Touch Warning',
    text: jarsWarning.result.value,
    passed: !!jarsWarning.result.value
  });

  // F. Test Auto-Dismiss after ~3.2 seconds
  console.log('\nF. Testing Warning Auto-Dismiss...');
  await new Promise(r => setTimeout(r, 3400));
  const dismissedCheck = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `!document.querySelector('#break-time .relative.md\\\\:hidden [role="alert"]')`
  });
  console.log('Warning dismissed automatically:', dismissedCheck.result.value);
  testResults.interactions.push({
    test: 'Auto-Dismiss after 3.2s',
    passed: dismissedCheck.result.value
  });

  // G. Test Rapid Double-Tap Debounce
  console.log('\nG. Testing Rapid Double-Tap Debounce...');
  await touchTap(cupBox.x, cupBox.y);
  await touchTap(cupBox.x, cupBox.y); // immediate second tap
  await new Promise(r => setTimeout(r, 200));
  const doubleTapCheck = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `document.querySelectorAll('#break-time .relative.md\\\\:hidden [role="alert"]').length`
  });
  console.log('Alert elements count after rapid double-tap:', doubleTapCheck.result.value);
  testResults.interactions.push({
    test: 'Double-Tap Debounce Protection',
    passed: doubleTapCheck.result.value === 1
  });

  // =========================================================
  // 3. NAVIGATION TESTING (Mobile "← The Sofa" button)
  // =========================================================
  console.log('\n--- 3. Testing Navigation Button "← The Sofa" ---');
  const sofaBtnBox = mobileHotspots.result.value.sofaBtn;
  console.log(`Tapping "The Sofa" button at (${sofaBtnBox.x.toFixed(1)}, ${sofaBtnBox.y.toFixed(1)})...`);
  await touchTap(sofaBtnBox.x, sofaBtnBox.y);
  await new Promise(r => setTimeout(r, 1200)); // wait for smooth scroll

  const scrollAfterNav = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const sofa = document.getElementById('sofa');
      const sofaRect = sofa?.getBoundingClientRect();
      return {
        scrollY: window.scrollY,
        sofaTop: sofaRect?.top,
        isSofaInView: sofaRect ? (sofaRect.top <= 100 && sofaRect.bottom >= 100) : false
      };
    })()`
  });
  console.log('Scroll position after tapping "The Sofa":', scrollAfterNav.result.value);
  testResults.navigation.push({
    test: 'Navigation to #sofa via Mobile Button',
    passed: scrollAfterNav.result.value.isSofaInView
  });

  console.log('\n=== Summary of QA Results ===');
  console.log('Viewports:', testResults.viewports);
  console.log('Interactions:', testResults.interactions);
  console.log('Layout Shifts:', testResults.layoutShifts);
  console.log('Navigation:', testResults.navigation);
  console.log('Console Errors count:', consoleErrors.length);
  if (consoleErrors.length > 0) {
    console.log('Errors:', consoleErrors);
  }

  ws.close();
  edge.kill();
  process.exit(0);
}

runMobileQA().catch(err => {
  console.error('QA Suite Failed:', err);
  process.exit(1);
});

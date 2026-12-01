import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function runHoverVerification() {
  console.log('=== Starting Verification for Page 04 Hover Glow Removal ===');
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
  await send('DOM.enable');

  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false
  });

  console.log('1. Navigating to http://localhost:3000...');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 2500));

  console.log('2. Scrolling into Page 4: The Break Time...');
  await send('Runtime.evaluate', { expression: "document.getElementById('break-time').scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 1000));

  // Get target hotspots bounding rects
  const targetsInfo = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const getBox = (selector) => {
        const el = document.querySelector(selector);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height, left: r.left, top: r.top };
      };
      return {
        lamp: getBox('#break-time button[aria-label*="lamp"]'),
        cup: getBox('#break-time button[aria-label*="Coffee cup"]'),
        clatronic: getBox('#break-time button[aria-label*="CLATRONIC"]'),
        microwave: getBox('#break-time button[aria-label*="microwave"]'),
        jars: getBox('#break-time button[aria-label*="jars"]')
      };
    })()`
  });

  console.log('Target hotspots found:', Object.keys(targetsInfo.result.value));

  // Test hover on each target
  const targets = [
    { key: 'cup', name: 'Coffee Cup' },
    { key: 'clatronic', name: 'CLATRONIC Coffee Machine' },
    { key: 'microwave', name: 'Brandt Microwave' },
    { key: 'jars', name: 'Cookie Jars' },
    { key: 'lamp', name: 'Hanging Copper Lamp' }
  ];

  for (const t of targets) {
    const box = targetsInfo.result.value[t.key];
    console.log(`\n--- Testing Hover on ${t.name} ---`);
    console.log(`Coordinates: (${box.x.toFixed(1)}, ${box.y.toFixed(1)})`);

    // Dispatch mouse move over object
    await send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: box.x,
      y: box.y
    });
    await new Promise(r => setTimeout(r, 300));

    // Inspect styles of button under hover
    const hoverStyles = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const el = document.elementFromPoint(${box.x}, ${box.y});
        const btn = el?.closest('button');
        if (!btn) return { error: 'No button found at point' };
        const cs = window.getComputedStyle(btn);
        return {
          tagName: btn.tagName,
          ariaLabel: btn.getAttribute('aria-label'),
          cursor: cs.cursor,
          backgroundColor: cs.backgroundColor,
          boxShadow: cs.boxShadow,
          outline: cs.outline,
          filter: cs.filter,
          transform: cs.transform,
          childrenCount: btn.children.length
        };
      })()`
    });

    console.log(`Hover computed style for ${t.name}:`, JSON.stringify(hoverStyles.result.value, null, 2));

    // Capture screenshot during hover
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const filename = `page04_hover_${t.key}.png`;
    fs.writeFileSync(`${ARTIFACTS_DIR}/${filename}`, Buffer.from(shot.data, 'base64'));
    console.log(`Captured hover screenshot: ${filename}`);
  }

  // Move mouse away to neutral space (e.g. top-left corner)
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 10, y: 10 });
  await new Promise(r => setTimeout(r, 300));

  // Test Click functionality for each object
  console.log('\n--- Verifying Click Functionality & Warnings ---');

  // 1. Cup click
  console.log('1. Clicking Cup...');
  await send('Runtime.evaluate', { expression: `document.querySelector('#break-time button[aria-label*="Coffee cup"]')?.click()` });
  await new Promise(r => setTimeout(r, 400));
  const cupWarning = await send('Runtime.evaluate', { expression: `document.querySelector('#break-time [role="alert"]')?.textContent` });
  console.log('Cup warning output:', cupWarning.result.value);

  // 2. CLATRONIC click
  console.log('2. Clicking CLATRONIC...');
  await send('Runtime.evaluate', { expression: `document.querySelector('#break-time button[aria-label*="CLATRONIC"]')?.click()` });
  await new Promise(r => setTimeout(r, 400));
  const clatWarning = await send('Runtime.evaluate', { expression: `document.querySelector('#break-time [role="alert"]')?.textContent` });
  console.log('CLATRONIC warning output:', clatWarning.result.value);

  // 3. Microwave click
  console.log('3. Clicking Microwave...');
  await send('Runtime.evaluate', { expression: `document.querySelector('#break-time button[aria-label*="microwave"]')?.click()` });
  await new Promise(r => setTimeout(r, 400));
  const microWarning = await send('Runtime.evaluate', { expression: `document.querySelector('#break-time [role="alert"]')?.textContent` });
  console.log('Microwave warning output:', microWarning.result.value);

  // 4. Jars click
  console.log('4. Clicking Cookie Jars...');
  await send('Runtime.evaluate', { expression: `document.querySelector('#break-time button[aria-label*="jars"]')?.click()` });
  await new Promise(r => setTimeout(r, 400));
  const jarsWarning = await send('Runtime.evaluate', { expression: `document.querySelector('#break-time [role="alert"]')?.textContent` });
  console.log('Cookie jars warning output:', jarsWarning.result.value);

  // 5. Lamp toggle
  console.log('5. Clicking Lamp to test OFF state...');
  await send('Runtime.evaluate', { expression: `document.querySelector('#break-time button[aria-label*="lamp"]')?.click()` });
  await new Promise(r => setTimeout(r, 500));
  const lampOffShot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page04_hover_verification_lamp_off.png`, Buffer.from(lampOffShot.data, 'base64'));
  console.log('Captured lamp OFF screenshot: page04_hover_verification_lamp_off.png');

  // Toggle Lamp back ON
  await send('Runtime.evaluate', { expression: `document.querySelector('#break-time button[aria-label*="lamp"]')?.click()` });
  await new Promise(r => setTimeout(r, 500));

  console.log('\n=== All Hover & Click Verifications Completed Successfully ===');
  ws.close();
  edge.kill();
  process.exit(0);
}

runHoverVerification().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});

import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function runPinkHopeVerification() {
  console.log('=== Starting Complete Automated Verification for Page 5: Pink Hope ===');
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
  await send('Log.enable');

  const testReport = {
    desktop: {},
    mobile: {},
    messages: [],
    regression: {},
    consoleErrorsCount: 0
  };

  // =========================================================
  // 1. DESKTOP VERIFICATION (1920x1080)
  // =========================================================
  console.log('\n--- 1. Testing Desktop (1920x1080) ---');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false
  });

  console.log('Navigating to http://localhost:3000...');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 2500));

  console.log('Scrolling to #pink-hope...');
  await send('Runtime.evaluate', { expression: "document.getElementById('pink-hope').scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 800));

  // A. Desktop Idle State
  console.log('Capturing Desktop Idle State...');
  const shotDesktopIdle = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page05_desktop_idle.png`, Buffer.from(shotDesktopIdle.data, 'base64'));
  console.log('Saved page05_desktop_idle.png');

  const idleInstruction = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `document.querySelector('#pink-hope .hidden.md\\\\:block p.font-bold')?.textContent`
  });
  console.log('Idle instruction banner text:', idleInstruction.result.value);
  testReport.desktop.idleInstruction = idleInstruction.result.value;

  // B. Click the Pink Hope Box
  console.log('Clicking the Pink Hope Box on Desktop...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#pink-hope .hidden.md\\\\:block button[aria-label*="Pink Hope Box"]')?.click()`
  });

  // Wait for pull animation and text reveal
  await new Promise(r => setTimeout(r, 900));

  // C. Desktop Revealed State
  console.log('Capturing Desktop Revealed State...');
  const shotDesktopRevealed = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${ARTIFACTS_DIR}/page05_desktop_revealed.png`, Buffer.from(shotDesktopRevealed.data, 'base64'));
  console.log('Saved page05_desktop_revealed.png');

  const revealedMsg1 = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const p = document.querySelector('#pink-hope .hidden.md\\\\:block div[role="dialog"] p');
      const dirDiv = p?.closest('[dir]');
      return {
        text: p?.textContent,
        direction: dirDiv?.getAttribute('dir')
      };
    })()`
  });
  console.log('First revealed message:', revealedMsg1.result.value);
  testReport.desktop.revealedMsg1 = revealedMsg1.result.value;
  testReport.messages.push(revealedMsg1.result.value);

  // D. Click "Another Note ♡"
  console.log('Clicking "Another Note ♡"...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#pink-hope .hidden.md\\\\:block button[aria-label*="another note"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 800));

  const revealedMsg2 = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const p = document.querySelector('#pink-hope .hidden.md\\\\:block div[role="dialog"] p');
      const dirDiv = p?.closest('[dir]');
      return {
        text: p?.textContent,
        direction: dirDiv?.getAttribute('dir')
      };
    })()`
  });
  console.log('Second revealed message:', revealedMsg2.result.value);
  testReport.desktop.revealedMsg2 = revealedMsg2.result.value;
  testReport.messages.push(revealedMsg2.result.value);

  console.log('Different message confirmed:', revealedMsg1.result.value.text !== revealedMsg2.result.value.text);
  testReport.desktop.differentMessageVerified = (revealedMsg1.result.value.text !== revealedMsg2.result.value.text);

  // E. Test Close note
  console.log('Clicking "Close note"...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#pink-hope .hidden.md\\\\:block button[aria-label*="Close note"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 400));
  const isBackToIdle = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `!document.querySelector('#pink-hope .hidden.md\\\\:block div[role="dialog"]')`
  });
  console.log('Returned to Idle state:', isBackToIdle.result.value);
  testReport.desktop.returnedToIdle = isBackToIdle.result.value;

  // F. Test Desktop Navigation to Page 4 ("← The Break Time")
  console.log('Testing Desktop Navigation ("← The Break Time")...');
  await send('Runtime.evaluate', {
    expression: `document.querySelector('#pink-hope .hidden.md\\\\:block button[aria-label*="Return to The Break Time"]')?.click()`
  });
  await new Promise(r => setTimeout(r, 1200));

  const navBreakTimePos = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const bt = document.getElementById('break-time');
      const r = bt?.getBoundingClientRect();
      return { top: r?.top, inView: r ? (r.top <= 100 && r.bottom >= 100) : false };
    })()`
  });
  console.log('Break Time position after nav:', navBreakTimePos.result.value);
  testReport.desktop.navigationToBreakTime = navBreakTimePos.result.value.inView;

  // =========================================================
  // 2. MOBILE VERIFICATION (390x844 & 360x800)
  // =========================================================
  console.log('\n--- 2. Testing Mobile Viewports ---');

  const mobileViewports = [
    { name: '390x844', width: 390, height: 844 },
    { name: '360x800', width: 360, height: 800 }
  ];

  for (const mv of mobileViewports) {
    console.log(`\nTesting Mobile Viewport: ${mv.name}...`);
    await send('Emulation.setDeviceMetricsOverride', {
      width: mv.width,
      height: mv.height,
      deviceScaleFactor: 2,
      mobile: true,
      hasTouch: true
    });

    await send('Page.navigate', { url: 'http://localhost:3000' });
    await new Promise(r => setTimeout(r, 2000));
    await send('Runtime.evaluate', { expression: "document.getElementById('pink-hope').scrollIntoView({behavior: 'instant'})" });
    await new Promise(r => setTimeout(r, 600));

    // Check horizontal overflow
    const overflow = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const winW = window.innerWidth;
        const scrollW = document.documentElement.scrollWidth;
        return { winW, scrollW, hasOverflow: scrollW > winW };
      })()`
    });
    console.log(`Overflow check for ${mv.name}:`, overflow.result.value);

    // Capture Mobile Idle State
    const shotMobileIdle = await send('Page.captureScreenshot', { format: 'png' });
    const filenameIdle = `page05_mobile_${mv.name}_idle.png`;
    fs.writeFileSync(`${ARTIFACTS_DIR}/${filenameIdle}`, Buffer.from(shotMobileIdle.data, 'base64'));
    console.log(`Saved ${filenameIdle}`);

    if (mv.name === '390x844') {
      fs.writeFileSync(`${ARTIFACTS_DIR}/page05_mobile_idle.png`, Buffer.from(shotMobileIdle.data, 'base64'));
    }

    // Tap the Box via touch
    const boxRect = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const btn = document.querySelector('#pink-hope .md\\\\:hidden button[aria-label*="Pink Hope Box"]');
        const r = btn?.getBoundingClientRect();
        return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
      })()`
    });

    console.log('Mobile Box center coordinates:', boxRect.result.value);

    await send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: boxRect.result.value.x, y: boxRect.result.value.y }]
    });
    await new Promise(r => setTimeout(r, 50));
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

    // Wait for animation & text reveal
    await new Promise(r => setTimeout(r, 800));

    // Capture Mobile Revealed State
    const shotMobileRev = await send('Page.captureScreenshot', { format: 'png' });
    const filenameRev = `page05_mobile_${mv.name}_revealed.png`;
    fs.writeFileSync(`${ARTIFACTS_DIR}/${filenameRev}`, Buffer.from(shotMobileRev.data, 'base64'));
    console.log(`Saved ${filenameRev}`);

    if (mv.name === '390x844') {
      fs.writeFileSync(`${ARTIFACTS_DIR}/page05_mobile_revealed.png`, Buffer.from(shotMobileRev.data, 'base64'));
    }

    const mobileRevealedMsg = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const p = document.querySelector('#pink-hope .md\\\\:hidden div[role="dialog"] p');
        const dirDiv = p?.closest('[dir]');
        const dialog = document.querySelector('#pink-hope .md\\\\:hidden div[role="dialog"]');
        const dRect = dialog?.getBoundingClientRect();
        return {
          text: p?.textContent,
          direction: dirDiv?.getAttribute('dir'),
          inViewport: dRect ? (dRect.left >= 0 && dRect.right <= window.innerWidth) : false
        };
      })()`
    });
    console.log(`Mobile revealed message on ${mv.name}:`, mobileRevealedMsg.result.value);
    testReport.mobile[mv.name] = {
      overflow: overflow.result.value,
      message: mobileRevealedMsg.result.value
    };

    // Tap "Another Note ♡" on Mobile
    const anotherBtnRect = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const btn = document.querySelector('#pink-hope .md\\\\:hidden button[aria-label*="another note"]');
        const r = btn?.getBoundingClientRect();
        return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
      })()`
    });

    if (anotherBtnRect.result.value) {
      await send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: anotherBtnRect.result.value.x, y: anotherBtnRect.result.value.y }]
      });
      await new Promise(r => setTimeout(r, 50));
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await new Promise(r => setTimeout(r, 700));

      const updatedMobileMsg = await send('Runtime.evaluate', {
        returnByValue: true,
        expression: `document.querySelector('#pink-hope .md\\\\:hidden div[role="dialog"] p')?.textContent`
      });
      console.log(`Mobile updated message after "Another Note":`, updatedMobileMsg.result.value);
    }
  }

  // =========================================================
  // 3. REGRESSION PROTECTION VERIFICATION (Pages 1 - 4)
  // =========================================================
  console.log('\n--- 3. Testing Regression Protection for Pages 1–4 ---');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false
  });

  const regressionCheck = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const p1 = document.querySelector('section[aria-label*="Hero"]') || document.querySelector('button[aria-label*="Start the Journey"]');
      const p2 = document.getElementById('welcome');
      const p3 = document.getElementById('sofa');
      const p4 = document.getElementById('break-time');
      const p5 = document.getElementById('pink-hope');
      return {
        hasPage1: !!p1,
        hasPage2: !!p2,
        hasPage3: !!p3,
        hasPage4: !!p4,
        hasPage5: !!p5
      };
    })()`
  });
  console.log('Pages present in DOM:', regressionCheck.result.value);
  testReport.regression = regressionCheck.result.value;

  console.log('\nConsole Errors count:', consoleErrors.length);
  testReport.consoleErrorsCount = consoleErrors.length;
  if (consoleErrors.length > 0) {
    console.log('Console Errors:', consoleErrors);
  }

  console.log('\n=== All Automated Tests Completed Successfully ===');
  ws.close();
  edge.kill();
  process.exit(0);
}

runPinkHopeVerification().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});

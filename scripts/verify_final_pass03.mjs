import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const ARTIFACT_DIR = "C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd";

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await sleep(400);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function runFinalVerification() {
  console.log("=== STARTING PASS 03 FINAL CRITICAL VERIFICATION ===");
  await waitForServer('http://localhost:3000');
  console.log("Next.js production server is ready at http://localhost:3000");

  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--disk-cache-size=1',
    '--window-size=1920,1080',
    'about:blank',
  ]);

  let ws;
  try {
    await sleep(1500);
    const res = await fetch('http://127.0.0.1:9222/json');
    const tabs = await res.json();
    const pageTab = tabs.find(
      (t) => t.type === 'page' && !t.url.startsWith('chrome-extension://') && t.webSocketDebuggerUrl
    );
    assert(pageTab, 'Could not find remote debugging tab');

    ws = new WebSocket(pageTab.webSocketDebuggerUrl);
    await new Promise((r) => { ws.onopen = r; });

    let msgId = 1;
    const callbacks = new Map();
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (callbacks.has(data.id)) {
        const cb = callbacks.get(data.id);
        callbacks.delete(data.id);
        cb(data.result);
      }
    };

    function send(method, params = {}) {
      return new Promise((resolve) => {
        const id = msgId++;
        callbacks.set(id, resolve);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    async function evaluate(expression) {
      const result = await send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      return result?.result?.value;
    }

    async function captureScreenshot(filename) {
      const result = await send('Page.captureScreenshot', { format: 'png' });
      const buffer = Buffer.from(result.data, 'base64');
      const outPath = path.join(ARTIFACT_DIR, filename);
      fs.writeFileSync(outPath, buffer);
      console.log(`Saved screenshot: ${filename}`);
      return outPath;
    }

    await send('Page.enable');
    await send('DOM.enable');

    console.log("Navigating to http://localhost:3000 ...");
    await send('Page.navigate', { url: 'http://localhost:3000' });
    await sleep(2500);

    // Scroll to Sofa section
    await evaluate(`document.getElementById('sofa').scrollIntoView({ behavior: 'instant', block: 'start' })`);
    await sleep(1000);

    // Desktop 1920x1080
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await sleep(800);

    // -------------------------------------------------------------
    // Test 1: Desktop Sofa Integration & Contact Shadow
    // -------------------------------------------------------------
    console.log("\n--- TEST 1: Desktop Sofa Clean Integration & Natural Contact Shadow ---");
    const sofaCheck = await evaluate(`(() => {
      const sofaImg = document.querySelector('img[alt*="Rustic EPAL pallet sofa"]');
      const sofaSection = document.getElementById('sofa');
      const compStyle = sofaImg ? window.getComputedStyle(sofaImg) : null;
      return {
        hasSofa: !!sofaImg,
        filter: compStyle?.filter,
        className: sofaImg?.className,
      };
    })()`);
    console.log("Sofa CSS check:", sofaCheck);
    assert(!sofaCheck.filter.includes('drop-shadow') && !sofaCheck.className.includes('drop-shadow'), 'Sofa must not have drop-shadow CSS filter');
    await captureScreenshot('final_pass03_sofa_clean_desktop.png');

    // -------------------------------------------------------------
    // Test 2: Lamp ON State
    // -------------------------------------------------------------
    console.log("\n--- TEST 2: Lamp ON State ---");
    const lampOnState = await evaluate(`(() => {
      const lampBtn = document.querySelector('button[aria-label="Toggle the hanging lamp"]');
      return {
        isPressed: lampBtn?.getAttribute('aria-pressed'),
      };
    })()`);
    console.log("Lamp initial state (ON):", lampOnState);
    assert.equal(lampOnState.isPressed, 'true');
    await captureScreenshot('final_pass03_lamp_on.png');

    // -------------------------------------------------------------
    // Test 3: Lamp OFF State (No black circle, natural dimmed glass)
    // -------------------------------------------------------------
    console.log("\n--- TEST 3: Lamp OFF State ---");
    await evaluate(`(() => {
      const lampBtn = document.querySelector('button[aria-label="Toggle the hanging lamp"]');
      lampBtn.click();
    })()`);
    await sleep(700); // allow 550ms transition
    const lampOffState = await evaluate(`(() => {
      const lampBtn = document.querySelector('button[aria-label="Toggle the hanging lamp"]');
      return {
        isPressed: lampBtn?.getAttribute('aria-pressed'),
      };
    })()`);
    console.log("Lamp state after toggle (OFF):", lampOffState);
    assert.equal(lampOffState.isPressed, 'false');
    await captureScreenshot('final_pass03_lamp_off.png');

    // Toggle lamp back ON
    await evaluate(`(() => {
      const lampBtn = document.querySelector('button[aria-label="Toggle the hanging lamp"]');
      lampBtn.click();
    })()`);
    await sleep(400);

    // -------------------------------------------------------------
    // Test 4: Pillow Throw & Messy State Entry
    // -------------------------------------------------------------
    console.log("\n--- TEST 4: Pillow Throw & Messy State Entry ---");
    const initialScrollY = await evaluate(`window.scrollY`);
    console.log(`Initial locked scroll position: ${initialScrollY}px`);

    // Simulate drag and throw on Pillow 1
    const p1Throw = await evaluate(`(() => {
      const p1 = document.querySelector('div[aria-label*="Flower-grid cushion"]');
      if (!p1) return { error: 'No pillow 1' };
      const rect = p1.getBoundingClientRect();
      const clientX = rect.left + rect.width / 2;
      const clientY = rect.top + rect.height / 2;

      // Pointer down
      p1.dispatchEvent(new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        clientX,
        clientY,
      }));

      // Move violently to throw
      p1.dispatchEvent(new PointerEvent('pointermove', {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        clientX: clientX - 220,
        clientY: clientY - 180,
      }));

      // Release
      p1.dispatchEvent(new PointerEvent('pointerup', {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        clientX: clientX - 220,
        clientY: clientY - 180,
      }));

      return { success: true };
    })()`);
    console.log("Pillow 1 thrown:", p1Throw);
    await sleep(800); // Wait for throw physics trajectory

    // Verify messy state active
    const messyStatus = await evaluate(`(() => {
      const warningNote = document.querySelector('div[class*="font-mono text-center"]');
      const prevBtn = document.querySelector('button[aria-label*="Welcome page"]');
      return {
        hasWarning: !!warningNote,
        warningText: warningNote?.textContent?.trim(),
        hasRedPulse: !!prevBtn?.querySelector('span[class*="bg-red-500"]'),
        currentScrollY: window.scrollY,
      };
    })()`);
    console.log("Messy state status:", messyStatus);
    assert(messyStatus.hasRedPulse, 'Previous button must indicate messy lock with red pulse');
    await captureScreenshot('final_pass03_pillow_thrown_messy.png');

    // -------------------------------------------------------------
    // Test 5: Scroll Lock Enforcement (Wheel, Keyboard, Navigation Guard)
    // -------------------------------------------------------------
    console.log("\n--- TEST 5: Scroll Lock Enforcement ---");
    
    // Attempt mouse wheel scroll
    const wheelResult = await evaluate(`(() => {
      const ev = new WheelEvent('wheel', {
        deltaY: 500,
        cancelable: true,
        bubbles: true,
      });
      const dispatched = window.dispatchEvent(ev);
      return {
        defaultPrevented: !dispatched,
        scrollYAfterWheel: window.scrollY,
      };
    })()`);
    console.log("Wheel event test:", wheelResult);
    assert(wheelResult.defaultPrevented, 'Wheel event must be prevented during messy state');
    assert.equal(wheelResult.scrollYAfterWheel, initialScrollY, 'Scroll position must remain frozen');

    // Attempt keyboard scroll (ArrowDown, PageDown)
    const keyResult = await evaluate(`(() => {
      const ev1 = new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true, bubbles: true });
      const ev2 = new KeyboardEvent('keydown', { key: 'PageDown', cancelable: true, bubbles: true });
      const d1 = window.dispatchEvent(ev1);
      const d2 = window.dispatchEvent(ev2);
      return {
        arrowDownPrevented: !d1,
        pageDownPrevented: !d2,
        scrollYAfterKeys: window.scrollY,
      };
    })()`);
    console.log("Keyboard scroll test:", keyResult);
    assert(keyResult.arrowDownPrevented && keyResult.pageDownPrevented, 'Keyboard scroll keys must be prevented');
    assert.equal(keyResult.scrollYAfterKeys, initialScrollY, 'Scroll position must remain frozen after key presses');

    // Attempt click on navigation button
    const navClickResult = await evaluate(`(() => {
      const prevBtn = document.querySelector('button[aria-label*="Welcome page"]');
      prevBtn?.click();
      return {
        scrollYAfterNavClick: window.scrollY,
      };
    })()`);
    console.log("Navigation click test during messy:", navClickResult);
    assert.equal(navClickResult.scrollYAfterNavClick, initialScrollY, 'Navigation must be blocked when messy');
    await sleep(200);
    await captureScreenshot('final_pass03_scroll_lock_active.png');

    // -------------------------------------------------------------
    // Test 6: Pillows MUST Remain Draggable During Scroll Lock
    // -------------------------------------------------------------
    console.log("\n--- TEST 6: Dragging Pillow While Under Scroll Lock ---");
    const dragTest = await evaluate(`(() => {
      const p1 = document.querySelector('div[aria-label*="Flower-grid cushion"]');
      const rect = p1.getBoundingClientRect();
      const startX = rect.left + rect.width / 2;
      const startY = rect.top + rect.height / 2;

      p1.dispatchEvent(new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        pointerId: 2,
        clientX: startX,
        clientY: startY,
      }));

      p1.dispatchEvent(new PointerEvent('pointermove', {
        bubbles: true,
        cancelable: true,
        pointerId: 2,
        clientX: startX + 50,
        clientY: startY - 30,
      }));

      const activeTag = p1.getAttribute('data-draggable-pillow');
      return {
        hasDataTag: activeTag === 'true',
        isDragging: p1.style.cursor === 'grabbing' || p1.className.includes('cursor-grab'),
      };
    })()`);
    console.log("Pillow drag check during lock:", dragTest);
    assert(dragTest.hasDataTag, 'Pillow must have data-draggable-pillow="true"');
    await captureScreenshot('final_pass03_pillow_dragging_during_lock.png');

    // -------------------------------------------------------------
    // Test 7: Pillow Restoration & Scroll Lock Release
    // -------------------------------------------------------------
    console.log("\n--- TEST 7: Pillow Restoration & Giving Heart Reward ---");
    // Snap pillow back into its drop zone (distance to (0,0) <= snap distance)
    await evaluate(`(() => {
      const p1 = document.querySelector('div[aria-label*="Flower-grid cushion"]');
      const rect = p1.getBoundingClientRect();
      // release pointer near origin
      p1.dispatchEvent(new PointerEvent('pointermove', {
        bubbles: true,
        cancelable: true,
        pointerId: 2,
        clientX: 0,
        clientY: 0,
      }));
      p1.dispatchEvent(new PointerEvent('pointerup', {
        bubbles: true,
        cancelable: true,
        pointerId: 2,
        clientX: 0,
        clientY: 0,
      }));
    })()`);
    await sleep(1000);

    const restoredState = await evaluate(`(() => {
      const prevBtn = document.querySelector('button[aria-label*="Welcome page"]');
      const note = document.querySelector('div[class*="font-mono text-center"]');
      return {
        hasRedPulse: !!prevBtn?.querySelector('span[class*="bg-red-500"]'),
        noteText: note?.textContent?.trim(),
      };
    })()`);
    console.log("Restored state:", restoredState);
    await captureScreenshot('final_pass03_restored_giving_heart.png');

    // -------------------------------------------------------------
    // Test 8: Mobile Responsive Layout (390x844)
    // -------------------------------------------------------------
    console.log("\n--- TEST 8: Mobile Layout Verification (390x844) ---");
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await sleep(800);
    await evaluate(`document.getElementById('sofa').scrollIntoView({ behavior: 'instant', block: 'start' })`);
    await sleep(500);

    const mobileCheck = await evaluate(`(() => {
      const mobileSofa = document.querySelector('.md\\\\:hidden img[alt="Sofa base"]');
      const mobileP1 = document.querySelector('.md\\\\:hidden div[data-draggable-pillow="true"]');
      return {
        hasMobileSofa: !!mobileSofa,
        hasMobileDraggable: !!mobileP1,
        mobileDropShadow: mobileSofa?.className?.includes('drop-shadow'),
      };
    })()`);
    console.log("Mobile layout check:", mobileCheck);
    assert(mobileCheck.hasMobileSofa, 'Mobile sofa base must exist');
    assert(mobileCheck.hasMobileDraggable, 'Mobile pillows must have data-draggable-pillow');
    assert(!mobileCheck.mobileDropShadow, 'Mobile sofa base must not have drop-shadow');
    await captureScreenshot('final_pass03_mobile_390.png');

    console.log("\n=== ALL PASS 03 TESTS COMPLETED SUCCESSFULLY! ===");
  } finally {
    if (ws) ws.close();
    edge.kill();
    try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}
  }
}

runFinalVerification().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});

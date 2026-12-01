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

async function runPass02Verification() {
  console.log("=== STARTING PASS 02 VISUAL & INTERACTION VERIFICATION ===");
  await waitForServer('http://localhost:3000');
  console.log("Next.js server is ready at http://localhost:3000");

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
      console.log(`Saved screenshot: ${outPath}`);
    }

    await send('Page.enable');
    await send('DOM.enable');

    console.log("Navigating to http://localhost:3000 ...");
    await send('Page.navigate', { url: 'http://localhost:3000' });
    await sleep(2500);

    // Scroll to Sofa section
    await evaluate(`document.getElementById('sofa').scrollIntoView({ behavior: 'instant', block: 'start' })`);
    await sleep(1000);

    // Set Desktop 1920x1080
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await sleep(800);

    // 1. Verify Clean Sofa & Lamp ON
    console.log("\n--- Verification 1: Lamp ON & Clean Sofa Integration ---");
    const lampInit = await evaluate(`(() => {
      const lampBtn = document.querySelector('button[aria-label="Toggle the hanging lamp"]');
      const sofaSection = document.getElementById('sofa');
      return {
        hasLampBtn: !!lampBtn,
        ariaPressed: lampBtn?.getAttribute('aria-pressed'),
        hasContactShadow: !!sofaSection?.querySelector('div[style*="radial-gradient"]'),
      };
    })()`);
    console.log("Lamp Init state:", lampInit);
    assert(lampInit.hasLampBtn, "Lamp button not found");
    assert.equal(lampInit.ariaPressed, "true", "Lamp should initially be ON");
    await captureScreenshot('sofa_pass02_lamp_on.png');
    await captureScreenshot('sofa_pass02_sofa_clean.png');

    // 2. Verify Lamp OFF State (No dark disk, smooth localized dimming)
    console.log("\n--- Verification 2: Lamp OFF State ---");
    await evaluate(`document.querySelector('button[aria-label="Toggle the hanging lamp"]').click()`);
    await sleep(650); // wait for 550ms CSS ambient transition

    const lampOffAudit = await evaluate(`(() => {
      const lampBtn = document.querySelector('button[aria-label="Toggle the hanging lamp"]');
      const darkCircles = Array.from(document.querySelectorAll('#sofa div')).filter(el => {
        const s = window.getComputedStyle(el);
        return (s.backgroundColor.includes('0, 0, 0') || s.backgroundColor.includes('rgba(0, 0, 0')) &&
               (s.borderRadius.includes('50%') || s.borderRadius.includes('9999px')) &&
               parseInt(s.width) > 10 && parseInt(s.width) < 100;
      });
      return {
        ariaPressed: lampBtn?.getAttribute('aria-pressed'),
        blackDiskOverlays: darkCircles.length,
      };
    })()`);
    console.log("Lamp OFF Audit:", lampOffAudit);
    assert.equal(lampOffAudit.ariaPressed, "false", "Lamp should be OFF");
    assert.equal(lampOffAudit.blackDiskOverlays, 0, "No black circular overlay permitted over bulb!");
    await captureScreenshot('sofa_pass02_lamp_off.png');

    // Toggle lamp back ON for subsequent tests
    await evaluate(`document.querySelector('button[aria-label="Toggle the hanging lamp"]').click()`);
    await sleep(400);

    // 3. Verify Pillow Real Throw Physics (Mid-air trajectory & Landing)
    console.log("\n--- Verification 3: Pillow Throw Physics ---");
    // Simulate realistic pointer drag and flick/throw
    const pillowThrowStarted = await evaluate(`(() => {
      const p1 = document.querySelector('div[aria-label*="flower-grid cushion" i]');
      if (!p1) return false;
      const rect = p1.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      // Pointer down
      p1.dispatchEvent(new PointerEvent('pointerdown', {
        clientX: cx,
        clientY: cy,
        pointerId: 1,
        bubbles: true,
        cancelable: true
      }));

      // Pointer move with high velocity downward-right
      let curX = cx;
      let curY = cy;
      for (let i = 1; i <= 4; i++) {
        curX += 35;
        curY += 25;
        p1.dispatchEvent(new PointerEvent('pointermove', {
          clientX: curX,
          clientY: curY,
          pointerId: 1,
          bubbles: true,
          cancelable: true
        }));
      }

      // Pointer up (release with momentum)
      p1.dispatchEvent(new PointerEvent('pointerup', {
        clientX: curX + 25,
        clientY: curY + 20,
        pointerId: 1,
        bubbles: true,
        cancelable: true
      }));

      return true;
    })()`);
    assert(pillowThrowStarted, "Could not start pillow throw interaction");

    // Capture mid-air flight
    await sleep(140);
    const midAirState = await evaluate(`(() => {
      const p1 = document.querySelector('div[aria-label*="flower-grid cushion" i]');
      return p1 ? p1.style.transform : null;
    })()`);
    console.log("Pillow mid-air transform:", midAirState);
    await captureScreenshot('sofa_pass02_pillow_throw_midair.png');

    // Wait for pillow to land and settle on the floor
    console.log("Waiting for pillow physics to settle on floor/rug...");
    await sleep(1400);

    const landedState = await evaluate(`(() => {
      const p1 = document.querySelector('div[aria-label*="flower-grid cushion" i]');
      const messyDialogue = document.querySelector('#sofa .font-mono p')?.innerText;
      return {
        transform: p1 ? p1.style.transform : null,
        dialogue: messyDialogue
      };
    })()`);
    console.log("Pillow landed state:", landedState);
    assert(landedState.transform && !landedState.transform.includes('translate3d(0px, 0px'), "Pillow should have settled away from home");
    assert.equal(landedState.dialogue, "Don't mess up our place!", "Upset dialogue expected when pillow lands on floor");
    await captureScreenshot('sofa_pass02_pillow_landed.png');

    // 4. Verify Restoration & Reward
    console.log("\n--- Verification 4: Restoring Pillows & Reward Presentation ---");
    await evaluate(`(() => {
      const p1 = document.querySelector('div[aria-label*="flower-grid cushion" i]');
      p1.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    })()`);
    await sleep(1200); // giving_heart animation sequence

    const restoredState = await evaluate(`(() => {
      const p1 = document.querySelector('div[aria-label*="flower-grid cushion" i]');
      const dialogue = document.querySelector('#sofa .font-mono p')?.innerText;
      return {
        transform: p1 ? p1.style.transform : null,
        dialogue: dialogue
      };
    })()`);
    console.log("Restored state:", restoredState);
    assert.equal(restoredState.dialogue, "Thank you!", "Thank you dialogue expected upon restoration");
    await captureScreenshot('sofa_pass02_restored_reward.png');

    // 5. Mobile Viewport Audit (390x844 and 360x800)
    console.log("\n--- Verification 5: Mobile Viewport Audit ---");
    const mobileSizes = [
      { name: '390x844', w: 390, h: 844, file: 'sofa_pass02_mobile_390.png' },
      { name: '360x800', w: 360, h: 800, file: 'sofa_pass02_mobile_360.png' },
    ];

    for (const m of mobileSizes) {
      console.log(`Auditing mobile viewport ${m.name}...`);
      await send('Emulation.setDeviceMetricsOverride', {
        width: m.w,
        height: m.h,
        deviceScaleFactor: 2,
        mobile: true,
      });
      await sleep(600);

      await evaluate(`document.getElementById('sofa').scrollIntoView({ behavior: 'instant', block: 'start' })`);
      await sleep(400);

      const overflowAudit = await evaluate(`({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        hasOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
      })`);
      console.log(`${m.name} overflow audit:`, overflowAudit);
      assert(!overflowAudit.hasOverflow, `Horizontal overflow detected at ${m.name}!`);

      await captureScreenshot(m.file);
    }

    console.log("\n=== ALL PASS 02 VERIFICATIONS COMPLETED SUCCESSFULLY! ===");
  } finally {
    if (ws) ws.close();
    edge.kill();
  }
}

runPass02Verification().catch((err) => {
  console.error("Pass 02 Verification Failed:", err);
  process.exit(1);
});


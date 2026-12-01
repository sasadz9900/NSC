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

async function runSofaVerification() {
  console.log("=== STARTING PAGE 03 'THE SOFA' VERIFICATION ===");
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
      const res = await send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      return res?.result?.value;
    }

    async function captureScreenshot(filename) {
      const res = await send('Page.captureScreenshot', { format: 'png' });
      const buffer = Buffer.from(res.data, 'base64');
      const outPath = path.join(ARTIFACT_DIR, filename);
      fs.writeFileSync(outPath, buffer);
      console.log(`Saved screenshot: ${outPath}`);
    }

    await send('Page.enable');
    await send('DOM.enable');

    // 1. Navigate to home
    console.log("Navigating to http://localhost:3000 ...");
    await send('Page.navigate', { url: 'http://localhost:3000' });
    await sleep(2500);

    // Verify sections exist
    const sections = await evaluate(`({
      hero: !!document.getElementById('hero'),
      welcome: !!document.getElementById('welcome'),
      sofa: !!document.getElementById('sofa')
    })`);
    console.log("Sections on page:", sections);
    assert(sections.hero, "Hero section missing");
    assert(sections.welcome, "Welcome section missing");
    assert(sections.sofa, "Sofa section missing");

    // Scroll to Sofa section
    await evaluate(`document.getElementById('sofa').scrollIntoView({ behavior: 'instant', block: 'start' })`);
    await sleep(1000);

    // -------------------------------------------------------------
    // DESKTOP VERIFICATION (1920x1080)
    // -------------------------------------------------------------
    console.log("--- Testing Desktop 1920x1080 ---");
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await sleep(800);

    // Capture initial clean idle state
    await captureScreenshot('sofa_desktop_idle.png');

    // Test Lamp Toggle
    console.log("Testing lamp toggle...");
    await evaluate(`document.querySelector('button[aria-label="Toggle the hanging lamp"]').click()`);
    await sleep(400);
    const lampState1 = await evaluate(`document.querySelector('button[aria-label="Toggle the hanging lamp"]').getAttribute('aria-pressed')`);
    console.log("Lamp state after click:", lampState1);
    await captureScreenshot('sofa_desktop_lamp_off.png');
    // Toggle lamp back ON
    await evaluate(`document.querySelector('button[aria-label="Toggle the hanging lamp"]').click()`);
    await sleep(300);

    // Test Guitar Pluck
    console.log("Testing guitar interaction...");
    await evaluate(`document.querySelector('button[aria-label="Play one guitar string"]').click()`);
    await sleep(300);

    // Test Pillow 1 Keyboard/Drag Move (Displace to make messy)
    console.log("Testing Pillow displacement (making sofa messy)...");
    const p1 = await evaluate(`(async () => {
      const btn = document.querySelector('div[aria-label="Flower-grid cushion (draggable)"]');
      btn.focus();
      btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true }));
      await new Promise(r => setTimeout(r, 60));
      btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true }));
      await new Promise(r => setTimeout(r, 60));
      btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true }));
      await new Promise(r => setTimeout(r, 60));
      return btn.style.transform;
    })()`);
    console.log("Pillow 1 transform after displacement:", p1);
    await sleep(1500); // Wait for upset animation to play and hold

    // Verify messy dialogue appeared
    const messyDialogue = await evaluate(`document.querySelector('#sofa .font-mono p')?.innerText`);
    console.log("Dialogue during messy sofa:", messyDialogue);
    assert(messyDialogue === "Don't mess up our place!", `Expected "Don't mess up our place!", got: "${messyDialogue}"`);

    // Test In-App Navigation Block while messy
    console.log("Testing in-app navigation block while messy...");
    await evaluate(`document.querySelector('button[aria-label="Go to Welcome page"]').click()`);
    await sleep(300);
    const blockedDialogue = await evaluate(`document.querySelector('#sofa .font-mono p')?.innerText`);
    console.log("Dialogue after clicking navigation while messy:", blockedDialogue);
    assert(
      blockedDialogue === "Wait! Please put the pillows back before you leave!",
      `Expected "Wait! Please put the pillows back before you leave!", got "${blockedDialogue}"`
    );
    await captureScreenshot('sofa_desktop_messy_warning.png');

    // Test Restoring Pillow 1 to Home
    console.log("Restoring Pillow 1 to home...");
    await evaluate(`(() => {
      const btn = document.querySelector('div[aria-label="Flower-grid cushion (draggable)"]');
      btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    })()`);
    await sleep(1200); // Wait for giving_heart animation sequence to play

    // Verify Thank You dialogue appeared and reward presented
    const restoredDialogue = await evaluate(`document.querySelector('#sofa .font-mono p')?.innerText`);
    console.log("Dialogue after restoring sofa:", restoredDialogue);
    assert(restoredDialogue === "Thank you!", `Expected "Thank you!", got "${restoredDialogue}"`);
    await captureScreenshot('sofa_desktop_restored_thankyou.png');

    // -------------------------------------------------------------
    // MOBILE VIEWPORTS VERIFICATION
    // -------------------------------------------------------------
    const mobileSizes = [
      { name: '390x844 (iPhone 12/13/14)', w: 390, h: 844, file: 'sofa_mobile_390.png' },
      { name: '375x812 (iPhone X/XS)', w: 375, h: 812, file: 'sofa_mobile_375.png' },
      { name: '360x800 (Android Standard)', w: 360, h: 800, file: 'sofa_mobile_360.png' },
      { name: '768x1024 (Tablet Portrait)', w: 768, h: 1024, file: 'sofa_tablet_768.png' },
    ];

    for (const m of mobileSizes) {
      console.log(`--- Testing ${m.name} ---`);
      await send('Emulation.setDeviceMetricsOverride', {
        width: m.w,
        height: m.h,
        deviceScaleFactor: 2,
        mobile: m.w < 768,
      });
      await sleep(800);

      // Verify no horizontal overflow
      const overflow = await evaluate(`({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        hasOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
      })`);
      console.log(`${m.name} overflow audit:`, overflow);
      assert(!overflow.hasOverflow, `Horizontal overflow detected at ${m.name}!`);

      await evaluate(`document.getElementById('sofa').scrollIntoView({ behavior: 'instant', block: 'start' })`);
      await sleep(500);
      await captureScreenshot(m.file);
    }

    console.log("=== ALL PAGE 03 'THE SOFA' VERIFICATIONS PASSED SUCCESSFULLY! ===");

  } finally {
    if (ws) ws.close();
    edge.kill();
  }
}

runSofaVerification().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});

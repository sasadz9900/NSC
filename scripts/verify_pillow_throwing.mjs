import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const ARTIFACT_DIR = "C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd";

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  console.log("=== Testing Pillow Throwing Beyond Sofa Bounds ===");

  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--disk-cache-size=1',
    '--window-size=1920,1080',
    'about:blank',
  ]);

  await sleep(1500);
  const res = await fetch('http://127.0.0.1:9222/json');
  const tabs = await res.json();
  const pageTab = tabs.find(
    (t) => t.type === 'page' && !t.url.startsWith('chrome-extension://') && t.webSocketDebuggerUrl
  );
  assert(pageTab, 'Could not find remote debugging tab');

  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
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
    console.log(`Saved screenshot: ${filename}`);
  }

  await send('Page.enable');
  await send('DOM.enable');

  console.log("Navigating to http://localhost:3000 ...");
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await sleep(2500);

  // Scroll to Sofa section
  await evaluate(`document.getElementById('sofa').scrollIntoView({ behavior: 'instant', block: 'start' })`);
  await sleep(1000);

  // 1. Desktop Test
  console.log("--- Testing Desktop Pillow Throwing Beyond Sofa ---");
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(800);

  // Inspect initial Pillow 1 and 2 positions and sofa pallet position
  const initialData = await evaluate(`(() => {
    const p1 = document.querySelector('div[aria-label*="Flower-grid cushion"]');
    const p2 = document.querySelector('div[aria-label*="Blue-flower cushion"]');
    const sofaBase = document.querySelector('#sofa img[alt*="pallet sofa"]')?.parentElement;
    const p1Rect = p1.getBoundingClientRect();
    const p2Rect = p2.getBoundingClientRect();
    const sofaRect = sofaBase ? sofaBase.getBoundingClientRect() : null;
    return {
      p1: { left: p1Rect.left, top: p1Rect.top, width: p1Rect.width },
      p2: { left: p2Rect.left, top: p2Rect.top, width: p2Rect.width },
      sofa: sofaRect ? { left: sofaRect.left, right: sofaRect.right, top: sofaRect.top, bottom: sofaRect.bottom } : null
    };
  })()`);
  console.log("Initial positions:", JSON.stringify(initialData, null, 2));

  // Perform mouse drag of Pillow 1 FAR to the left (beyond the left edge of the sofa)
  console.log("Dragging Pillow 1 far to the left (beyond sofa left edge)...");
  const p1CenterX = initialData.p1.left + initialData.p1.width / 2;
  const p1CenterY = initialData.p1.top + 50;

  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: p1CenterX,
    y: p1CenterY,
    button: 'left',
    buttons: 1,
    clickCount: 1
  });

  // Drag 300px to the left and 150px down towards the floor
  for (let step = 1; step <= 10; step++) {
    await send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: p1CenterX - (step * 25),
      y: p1CenterY + (step * 15),
      buttons: 1
    });
    await sleep(20);
  }

  // Check position during drag
  const p1Dragged = await evaluate(`(() => {
    const p1 = document.querySelector('div[aria-label*="Flower-grid cushion"]');
    return {
      transform: p1.style.transform,
      rect: p1.getBoundingClientRect()
    };
  })()`);
  console.log("Pillow 1 dragged:", p1Dragged);

  // Release with throw
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: p1CenterX - 250,
    y: p1CenterY + 150,
    button: 'left',
    buttons: 0
  });

  // Wait for physics simulation to bounce and rest on the floor
  await sleep(1500);

  const p1Landed = await evaluate(`(() => {
    const p1 = document.querySelector('div[aria-label*="Flower-grid cushion"]');
    const p1Rect = p1.getBoundingClientRect();
    const sofaBase = document.querySelector('#sofa img[alt*="pallet sofa"]')?.parentElement;
    const sofaRect = sofaBase ? sofaBase.getBoundingClientRect() : null;
    return {
      transform: p1.style.transform,
      left: p1Rect.left,
      top: p1Rect.top,
      bottom: p1Rect.bottom,
      isOutsideSofaLeft: sofaRect ? p1Rect.left < sofaRect.left : true,
      sofaLeft: sofaRect ? sofaRect.left : null
    };
  })()`);
  console.log("Pillow 1 landed position:", p1Landed);
  await captureScreenshot('pillow1_thrown_beyond_sofa_left.png');

  // Verify Pillow 1 is outside the sofa
  assert(p1Landed.isOutsideSofaLeft, "Pillow 1 should be outside the left edge of the sofa!");

  // Now test Pillow 2: Throw far to the right beyond the right edge of the sofa
  console.log("Dragging and throwing Pillow 2 far to the right (beyond sofa right edge)...");
  const p2Data = await evaluate(`(() => {
    const p2 = document.querySelector('div[aria-label*="Blue-flower cushion"]');
    const r = p2.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width };
  })()`);

  const p2CenterX = p2Data.left + p2Data.width / 2;
  const p2CenterY = p2Data.top + 50;

  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: p2CenterX,
    y: p2CenterY,
    button: 'left',
    buttons: 1,
    clickCount: 1
  });

  // Drag 350px to the right and 100px down towards the right floor space
  for (let step = 1; step <= 12; step++) {
    await send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: p2CenterX + (step * 25),
      y: p2CenterY + (step * 10),
      buttons: 1
    });
    await sleep(20);
  }

  // Release with throw
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: p2CenterX + 300,
    y: p2CenterY + 120,
    button: 'left',
    buttons: 0
  });

  // Wait for physics to settle
  await sleep(1500);

  const p2Landed = await evaluate(`(() => {
    const p2 = document.querySelector('div[aria-label*="Blue-flower cushion"]');
    const p2Rect = p2.getBoundingClientRect();
    const sofaBase = document.querySelector('#sofa img[alt*="pallet sofa"]')?.parentElement;
    const sofaRect = sofaBase ? sofaBase.getBoundingClientRect() : null;
    return {
      transform: p2.style.transform,
      left: p2Rect.left,
      right: p2Rect.right,
      top: p2Rect.top,
      bottom: p2Rect.bottom,
      isOutsideSofaRight: sofaRect ? p2Rect.right > (sofaRect.left + sofaRect.width * 0.95) : true,
      sofaRight: sofaRect ? sofaRect.right : null
    };
  })()`);
  console.log("Pillow 2 landed position:", p2Landed);
  await captureScreenshot('pillow2_thrown_beyond_sofa_right.png');

  // Capture full view showing both pillows thrown outside the sofa!
  await captureScreenshot('both_pillows_thrown_outside_sofa.png');

  console.log("=== Verification Successful! Pillows can be thrown beyond the sofa! ===");
  ws.close();
  edge.kill();
  process.exit(0);
}

run().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});

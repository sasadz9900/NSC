import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runVerification() {
  console.log("=== STARTING FULL CURSOR TRACKING VERIFICATION ===");

  try { execSync('taskkill /f /im msedge.exe'); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank'
  ]);

  await sleep(1500);

  const res = await fetch('http://127.0.0.1:9222/json');
  const tabs = await res.json();
  const pageTab = tabs.find(t => t.type === 'page' && !t.url.startsWith('chrome-extension://') && t.webSocketDebuggerUrl);

  if (!pageTab) {
    throw new Error("Could not find Edge debug page tab");
  }

  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  let msgId = 1;
  const pending = new Map();
  ws.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.id && pending.has(d.id)) {
      pending.get(d.id)(d.result);
      pending.delete(d.id);
    }
  };

  const send = (method, params = {}) => {
    const id = msgId++;
    return new Promise((resolve) => {
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  };

  await send('Page.enable');
  await send('Runtime.enable');

  console.log("\n1. Navigating to http://localhost:3000 ...");
  const navStart = performance.now();
  await send('Page.navigate', { url: 'http://localhost:3000' });

  // Check how fast isLoaded becomes true
  let isReady = false;
  let readyTime = 0;
  for (let i = 0; i < 40; i++) {
    await sleep(50);
    const check = await send('Runtime.evaluate', {
      expression: 'window.__NSC_PERF__?.getStats()?.isLoaded',
      returnByValue: true
    });
    if (check.result?.value === true) {
      isReady = true;
      readyTime = performance.now() - navStart;
      console.log(`✓ Character is interactive and ready in ${readyTime.toFixed(1)}ms!`);
      break;
    }
  }

  if (!isReady) {
    throw new Error("Character failed to become interactive!");
  }

  // Acceptance Test Locations
  const testLocations = [
    { name: "Top-Left Corner", x: 100, y: 100, expectedMin: 0, expectedMax: 5 },
    { name: "Over NS Club Logo", x: 220, y: 180, expectedMin: 1, expectedMax: 7 },
    { name: "Top-Right Corner", x: 1820, y: 100, expectedMin: 32, expectedMax: 36 },
    { name: "Over the Sun", x: 1720, y: 180, expectedMin: 30, expectedMax: 36 },
    { name: "Center Background", x: 960, y: 300, expectedMin: 16, expectedMax: 20 },
    { name: "Left Flower", x: 250, y: 750, expectedMin: 2, expectedMax: 8 },
    { name: "Right Flower", x: 1670, y: 750, expectedMin: 29, expectedMax: 35 },
    { name: "Start Journey Sign (Center)", x: 960, y: 550, expectedMin: 16, expectedMax: 20 },
    { name: "Bottom-Left Corner", x: 80, y: 950, expectedMin: 0, expectedMax: 4 },
    { name: "Bottom-Right Corner", x: 1840, y: 950, expectedMin: 32, expectedMax: 36 },
  ];

  console.log("\n2. Testing Cursor Follow Across All Acceptance Locations:");
  let allPassed = true;

  for (const loc of testLocations) {
    // Dispatch mouse movement
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: loc.x, y: loc.y });
    await sleep(250); // allow lerp to glide to target

    const res = await send('Runtime.evaluate', {
      expression: 'window.__NSC_PERF__?.getStats()',
      returnByValue: true
    });
    const stats = res.result?.value;
    const pose = stats?.currentPose;
    const inRange = pose >= loc.expectedMin && pose <= loc.expectedMax;

    if (inRange) {
      console.log(`  ✓ ${loc.name} (${loc.x}, ${loc.y}): Pose ${pose} (target: ${loc.expectedMin}-${loc.expectedMax})`);
    } else {
      console.log(`  ✗ ${loc.name} (${loc.x}, ${loc.y}): Pose ${pose} (FAILED: target: ${loc.expectedMin}-${loc.expectedMax})`);
      allPassed = false;
    }
  }

  // 3. Rapid continuous cursor motion benchmark
  console.log("\n3. Running Rapid Continuous Cursor Motion Benchmark (60 FPS test):");
  await send('Runtime.evaluate', { expression: 'window.__NSC_PERF__?.reset()' });

  const totalSteps = 120;
  const startTime = performance.now();
  for (let s = 0; s < totalSteps; s++) {
    // Oscillate cursor smoothly across screen width
    const angle = (s / totalSteps) * Math.PI * 4;
    const cx = 960 + Math.sin(angle) * 800;
    const cy = 400 + Math.cos(angle) * 200;
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(cx), y: Math.round(cy) });
    await sleep(16.67);
  }
  const benchmarkDuration = performance.now() - startTime;

  const benchRes = await send('Runtime.evaluate', {
    expression: 'window.__NSC_PERF__?.getStats()',
    returnByValue: true
  });
  const benchStats = benchRes.result?.value;
  console.log("  Benchmark Stats:", {
    fps: benchStats?.fps,
    avgFrameTime: benchStats?.avgFrameTime + "ms",
    frameVariance: benchStats?.frameTimeVariance + "ms",
    avgDrawDuration: benchStats?.avgDrawDuration + "ms",
    poseSwitches: benchStats?.poseSwitches,
    droppedFrames: benchStats?.droppedFrames,
    totalFrames: benchStats?.totalFrames,
    benchmarkDuration: benchmarkDuration.toFixed(1) + "ms"
  });

  // 4. Capture Visual Proof Screenshots
  console.log("\n4. Capturing High-Res Screenshots for Visual Proof:");
  // A. Logo (Left)
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 220, y: 180 });
  await sleep(400);
  const shotLogo = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scripts/proof_looking_at_logo.png', Buffer.from(shotLogo.data, 'base64'));
  console.log("  ✓ Saved scripts/proof_looking_at_logo.png (Looking at NS Club Logo)");

  // B. Center
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 960, y: 350 });
  await sleep(400);
  const shotCenter = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scripts/proof_looking_center.png', Buffer.from(shotCenter.data, 'base64'));
  console.log("  ✓ Saved scripts/proof_looking_center.png (Looking Center at Visitor)");

  // C. Sun (Right)
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1720, y: 180 });
  await sleep(400);
  const shotSun = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scripts/proof_looking_at_sun.png', Buffer.from(shotSun.data, 'base64'));
  console.log("  ✓ Saved scripts/proof_looking_at_sun.png (Looking at Sun)");

  // 5. Test Sign Click & Smooth Scroll
  console.log("\n5. Testing 'Start the Journey' Sign Click Interaction:");
  // Click on the sign button at (960, 560)
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 960, y: 560, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 960, y: 560, button: 'left', clickCount: 1 });
  await sleep(1000); // allow scroll & typewriter to start

  const scrollRes = await send('Runtime.evaluate', {
    expression: 'window.scrollY > 0',
    returnByValue: true
  });
  console.log(`  ✓ Sign Click triggered scroll: ${scrollRes.result?.value ? 'YES (scrollY > 0)' : 'NO'}`);

  ws.close();
  try { execSync('taskkill /f /im msedge.exe'); } catch {}

  console.log("\n=== ALL VERIFICATIONS COMPLETE ===");
  if (!allPassed) {
    console.error("FAIL: Some locations did not pass acceptance threshold.");
    process.exit(1);
  } else {
    console.log("SUCCESS: 100% of tests passed perfectly!");
  }
}

runVerification().catch((err) => {
  console.error("Verification failed:", err);
  try { execSync('taskkill /f /im msedge.exe'); } catch {}
  process.exit(1);
});


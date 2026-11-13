import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function verify() {
  console.log("=== STARTING HEADER & DOWNWARD TRACKING VERIFICATION ===");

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
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await sleep(1500);

  // 1. Verify Top Header
  console.log("\n1. Verifying Top Header Elements:");

  // Check Official NSC Logo
  const logoInfo = await send('Runtime.evaluate', {
    expression: `(() => {
      const img = document.querySelector('header img[src*="nsc-logo.png"]');
      if (!img) return null;
      const rect = img.getBoundingClientRect();
      return { src: img.src, left: rect.left, top: rect.top, width: rect.width, height: rect.height };
    })()`,
    returnByValue: true
  });
  console.log("  Official Logo:", logoInfo.result?.value);
  const logoValid = logoInfo.result?.value && logoInfo.result.value.left < 100 && logoInfo.result.value.top < 60;
  console.log(`  ✓ Logo at top-left corner: ${logoValid ? 'YES' : 'NO'}`);

  // Check JOIN US ↗ Link
  const joinInfo = await send('Runtime.evaluate', {
    expression: `(() => {
      const a = Array.from(document.querySelectorAll('header a')).find(el => el.textContent.includes('JOIN US'));
      if (!a) return null;
      const rect = a.getBoundingClientRect();
      return { text: a.textContent.trim(), href: a.getAttribute('href'), right: window.innerWidth - rect.right, top: rect.top };
    })()`,
    returnByValue: true
  });
  console.log("  JOIN US Link:", joinInfo.result?.value);
  const joinValid = joinInfo.result?.value && joinInfo.result.value.href === '#contact' && joinInfo.result.value.right < 100;
  console.log(`  ✓ JOIN US ↗ at top-right corner linking to #contact: ${joinValid ? 'YES' : 'NO'}`);

  // 2. Verify Downward Cursor Tracking
  console.log("\n2. Verifying Downward Cursor Movement (Must NEVER look up):");
  const downTestPoints = [
    { label: "Top-Left", x: 220, y: 150 },
    { label: "Mid-Left", x: 220, y: 500 },
    { label: "Bottom-Left (Down)", x: 220, y: 850 },
    { label: "Top-Center", x: 960, y: 150 },
    { label: "Mid-Center", x: 960, y: 500 },
    { label: "Bottom-Center (Sign / Down)", x: 960, y: 700 },
    { label: "Top-Right", x: 1750, y: 150 },
    { label: "Mid-Right", x: 1750, y: 500 },
    { label: "Bottom-Right (Down)", x: 1750, y: 850 },
  ];

  let downTrackingValid = true;
  for (const pt of downTestPoints) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x, y: pt.y });
    await sleep(200);
    const stats = await send('Runtime.evaluate', {
      expression: 'window.__NSC_PERF__?.getStats()',
      returnByValue: true
    });
    const pose = stats.result?.value?.currentPose;
    // Pose should NEVER be -1 (the nod / head tilt up pose)
    const isNormalPose = pose >= 0 && pose <= 36;
    if (!isNormalPose) {
      console.log(`  ✗ ${pt.label} (${pt.x}, ${pt.y}): Pose ${pose} (FAILED: Looked up with pose -1)`);
      downTrackingValid = false;
    } else {
      console.log(`  ✓ ${pt.label} (${pt.x}, ${pt.y}): Pose ${pose} (Smooth tracking, did not look up)`);
    }
  }

  // 3. Test clicking JOIN US ↗ smooth scroll
  console.log("\n3. Testing click on JOIN US ↗:");
  await send('Runtime.evaluate', {
    expression: `(() => {
      const a = Array.from(document.querySelectorAll('header a')).find(el => el.textContent.includes('JOIN US'));
      if (a) a.click();
    })()`
  });
  await sleep(1000);
  const scrollAfterJoin = await send('Runtime.evaluate', {
    expression: 'window.scrollY > 0',
    returnByValue: true
  });
  console.log(`  ✓ JOIN US clicked, scrolled to #contact: ${scrollAfterJoin.result?.value ? 'YES' : 'NO'}`);

  // 4. Capture Proof Screenshot of the Top Header & Hero
  console.log("\n4. Capturing High-Res Screenshot of Top Header & Hero:");
  await send('Runtime.evaluate', { expression: 'window.scrollTo(0, 0)' });
  await sleep(500);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 960, y: 350 });
  await sleep(400);
  const shotHeader = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scripts/proof_top_header.png', Buffer.from(shotHeader.data, 'base64'));
  console.log("  ✓ Saved scripts/proof_top_header.png");

  ws.close();
  try { execSync('taskkill /f /im msedge.exe'); } catch {}

  const allPassed = logoValid && joinValid && downTrackingValid && scrollAfterJoin.result?.value;
  if (allPassed) {
    console.log("\n=== ALL HEADER & TRACKING TESTS PASSED 100%! ===");
  } else {
    console.error("\nFAIL: One or more checks did not pass.");
    process.exit(1);
  }
}

verify().catch((err) => {
  console.error("Verification error:", err);
  try { execSync('taskkill /f /im msedge.exe'); } catch {}
  process.exit(1);
});


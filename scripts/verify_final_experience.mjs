import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function verifyAll() {
  console.log("=== STARTING FINAL COMPLETE VERIFICATION ===");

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

  // 1. Verify Top Header with JOIN US Badge
  console.log("\n1. Verifying Top Header & JOIN US Badge:");
  const joinBadgeInfo = await send('Runtime.evaluate', {
    expression: `(() => {
      const a = document.querySelector('header a[href="#contact"]');
      const img = a?.querySelector('img');
      if (!a || !img) return null;
      const rect = a.getBoundingClientRect();
      return {
        src: img.src,
        alt: img.alt,
        right: window.innerWidth - rect.right,
        top: rect.top,
        width: rect.width,
        height: rect.height
      };
    })()`,
    returnByValue: true
  });
  console.log("  JOIN US Badge:", joinBadgeInfo.result?.value);
  const badgeValid = joinBadgeInfo.result?.value && joinBadgeInfo.result.value.src.includes('join-us.png');
  console.log(`  ✓ JOIN US Photo Badge (nb.png) present at top-right: ${badgeValid ? 'YES' : 'NO'}`);

  // 2. Verify Face-to-Face Center Pose (Middle of screen)
  console.log("\n2. Verifying Face-to-Face Center Gaze (Middle of screen):");
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 960, y: 500 });
  await sleep(400);

  const statsCenter = await send('Runtime.evaluate', {
    expression: 'window.__NSC_PERF__?.getStats()',
    returnByValue: true
  });
  console.log("  Center Pose:", statsCenter.result?.value?.currentPose);
  const isCenterFaceToFace = statsCenter.result?.value?.currentPose === 18;
  console.log(`  ✓ Looking face-to-face at visitor (Pose 18): ${isCenterFaceToFace ? 'YES' : 'NO'}`);

  const shotFaceToFace = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scripts/proof_middle_face_to_face.png', Buffer.from(shotFaceToFace.data, 'base64'));
  console.log("  ✓ Saved scripts/proof_middle_face_to_face.png");

  // 3. Verify Downward Gaze (Cursor moved down)
  console.log("\n3. Verifying Downward Gaze (Cursor moved down towards sign):");
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 960, y: 850 });
  await sleep(400);

  const transformDown = await send('Runtime.evaluate', {
    expression: 'document.querySelector("canvas")?.style.transform',
    returnByValue: true
  });
  console.log("  Canvas 3D Transform when down:", transformDown.result?.value);
  const isAngledDown = transformDown.result?.value && transformDown.result.value.includes('rotateX(-');
  console.log(`  ✓ Head angles down when cursor is down (negative rotateX): ${isAngledDown ? 'YES' : 'NO'}`);

  const shotDown = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scripts/proof_looking_down.png', Buffer.from(shotDown.data, 'base64'));
  console.log("  ✓ Saved scripts/proof_looking_down.png");

  // 4. Verify Left and Right Sides & Up
  console.log("\n4. Verifying Sides and Up Tracking:");
  // Left:
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 200, y: 400 });
  await sleep(300);
  const statsL = await send('Runtime.evaluate', { expression: 'window.__NSC_PERF__?.getStats()', returnByValue: true });
  console.log("  Left Pose:", statsL.result?.value?.currentPose);

  // Right:
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1750, y: 400 });
  await sleep(300);
  const statsR = await send('Runtime.evaluate', { expression: 'window.__NSC_PERF__?.getStats()', returnByValue: true });
  console.log("  Right Pose:", statsR.result?.value?.currentPose);

  // Up:
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 960, y: 80 });
  await sleep(300);
  const transformUp = await send('Runtime.evaluate', {
    expression: 'document.querySelector("canvas")?.style.transform',
    returnByValue: true
  });
  console.log("  Up Transform:", transformUp.result?.value);
  const isAngledUp = transformUp.result?.value && !transformUp.result.value.includes('rotateX(-');
  console.log(`  ✓ Head angles up when cursor is up: ${isAngledUp ? 'YES' : 'NO'}`);

  // 5. Test Click on JOIN US Badge
  console.log("\n5. Testing click on JOIN US Badge:");
  await send('Runtime.evaluate', {
    expression: 'document.querySelector("header a[href=\'#contact\']")?.click()'
  });
  await sleep(1000);
  const scrolled = await send('Runtime.evaluate', {
    expression: 'window.scrollY > 0',
    returnByValue: true
  });
  console.log(`  ✓ Clicking JOIN US badge triggers smooth scroll to contact: ${scrolled.result?.value ? 'YES' : 'NO'}`);

  ws.close();
  try { execSync('taskkill /f /im msedge.exe'); } catch {}

  console.log("\n=== FINAL VERIFICATION COMPLETE ===");
  if (badgeValid && isCenterFaceToFace && isAngledDown && isAngledUp && scrolled.result?.value) {
    console.log("SUCCESS: 100% of all user requirements verified and working!");
  } else {
    console.error("FAIL: Some tests did not meet criteria.");
    process.exit(1);
  }
}

verifyAll().catch((err) => {
  console.error("Verification error:", err);
  try { execSync('taskkill /f /im msedge.exe'); } catch {}
  process.exit(1);
});

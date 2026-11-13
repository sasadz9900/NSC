import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function verifySignHover() {
  console.log("=== VERIFYING SIGN HOVER INTERACTION ===");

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

  // 1. Move to logo (x=220, y=180)
  console.log("1. Moving cursor over NS Club logo (220, 180)...");
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 220, y: 180 });
  await sleep(400);
  const statsLogo = await send('Runtime.evaluate', {
    expression: 'window.__NSC_PERF__?.getStats()',
    returnByValue: true
  });
  console.log("  Pose looking at logo:", statsLogo.result?.value?.currentPose);

  // 2. Move directly onto "Start the Journey" sign button center (x=960, y=650)
  console.log("\n2. Moving cursor ONTO 'Start the Journey' sign (960, 650)...");
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 960, y: 650 });
  await sleep(400);

  const statsOnSign = await send('Runtime.evaluate', {
    expression: 'window.__NSC_PERF__?.getStats()',
    returnByValue: true
  });
  console.log("  Pose while on sign:", statsOnSign.result?.value?.currentPose);
  const isLookingAtSign = statsOnSign.result?.value?.currentPose === -1;
  console.log(`  ✓ Looking down at sign (Pose -1 / nod pose): ${isLookingAtSign ? 'YES' : 'NO'}`);

  // Capture screenshot of looking down at the sign
  const shotSign = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('scripts/proof_looking_down_at_sign.png', Buffer.from(shotSign.data, 'base64'));
  console.log("  ✓ Saved scripts/proof_looking_down_at_sign.png");

  // 3. Keep cursor on sign for another 600ms to ensure it does NOT revert prematurely
  await sleep(600);
  const statsStillOnSign = await send('Runtime.evaluate', {
    expression: 'window.__NSC_PERF__?.getStats()',
    returnByValue: true
  });
  console.log("  Pose after 1 second on sign:", statsStillOnSign.result?.value?.currentPose);
  const stillLooking = statsStillOnSign.result?.value?.currentPose === -1;
  console.log(`  ✓ Head stays tilted down at sign while cursor is on sign: ${stillLooking ? 'YES' : 'NO'}`);

  // 4. Move cursor OFF the sign back to the sun (x=1750, y=180)
  console.log("\n3. Moving cursor OFF sign to the Sun (1750, 180)...");
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1750, y: 180 });
  await sleep(400);
  const statsSun = await send('Runtime.evaluate', {
    expression: 'window.__NSC_PERF__?.getStats()',
    returnByValue: true
  });
  console.log("  Pose looking at sun:", statsSun.result?.value?.currentPose);
  const isTrackingSun = statsSun.result?.value?.currentPose >= 30;
  console.log(`  ✓ Resumed tracking smoothly to sun (Pose >= 30): ${isTrackingSun ? 'YES' : 'NO'}`);

  ws.close();
  try { execSync('taskkill /f /im msedge.exe'); } catch {}

  if (isLookingAtSign && stillLooking && isTrackingSun) {
    console.log("\n=== ALL SIGN HOVER TESTS PASSED PERFECTLY! ===");
  } else {
    console.error("\nFAIL: Sign hover interaction did not meet criteria.");
    process.exit(1);
  }
}

verifySignHover().catch((err) => {
  console.error(err);
  try { execSync('taskkill /f /im msedge.exe'); } catch {}
  process.exit(1);
});

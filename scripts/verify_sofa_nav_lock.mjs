import { spawn, execSync } from 'node:child_process';
import assert from 'node:assert/strict';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await sleep(300);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  console.log("=== STARTING SOFA NAVIGATION LOCK VERIFICATION ===");
  await waitForServer('http://localhost:3000');

  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--disk-cache-size=1',
    '--window-size=1440,900',
    'about:blank',
  ]);

  let ws;
  let msgId = 1;
  const pending = new Map();

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = msgId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async function evalExpr(expression) {
    const code = expression.trim().startsWith('function') || expression.trim().startsWith('(()')
      ? expression
      : `(() => {\n${expression}\n})()`;
    const res = await send('Runtime.evaluate', {
      expression: code,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.result?.exceptionDetails) {
      throw new Error(JSON.stringify(res.result.exceptionDetails));
    }
    return res.result?.result?.value;
  }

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

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.id && pending.has(data.id)) {
        const { resolve, reject } = pending.get(data.id);
        pending.delete(data.id);
        if (data.error) reject(data.error);
        else resolve(data);
      }
    };

    await send('Page.enable');
    await send('DOM.enable');
    await send('Runtime.enable');

    console.log("1. Navigating to http://localhost:3000/ ...");
    await send('Page.navigate', { url: 'http://localhost:3000/' });
    await sleep(2500);

    // Verify initial clean state
    const initialMessy = await evalExpr("return window.__nsc_sofa_messy ?? false;");
    console.log(`Initial messy state: ${initialMessy}`);

    // Scroll to #sofa
    console.log("2. Scrolling to #sofa ...");
    await evalExpr(`
      const el = document.getElementById("sofa");
      if (el) el.scrollIntoView();
    `);
    await sleep(1000);

    // Verify pillow 1 exists
    const pillowExists = await evalExpr(`
      const p1 = document.querySelector('[aria-label*="Flower-grid cushion"]');
      return p1 !== null;
    `);
    console.log(`Pillow 1 exists: ${pillowExists}`);
    assert(pillowExists, "Pillow 1 element not found");

    // Displace pillow 1 by focusing and pressing ArrowLeft multiple times
    console.log("3. Displacing Pillow 1 to make sofa messy...");
    await evalExpr(`
      const p1 = document.querySelector('[aria-label*="Flower-grid cushion"]');
      p1.focus();
      for (let i = 0; i < 10; i++) {
        p1.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true }));
      }
    `);
    await sleep(600);

    // Check if messy state is true
    const isMessyNow = await evalExpr(`
      // Check speech note text or dialogue
      const note = document.querySelector('#sofa p');
      const text = note ? note.textContent : '';
      return text.includes("Don't mess up our place") || text.includes("Wait!");
    `);
    console.log(`Dialogue shows messy reaction: ${isMessyNow}`);
    assert(isMessyNow, "Character did not react to messy sofa");

    // Attempt 1: Try to click "Join Us" badge while messy
    console.log("4. Attempting to click JOIN US badge while sofa is messy...");
    const urlBeforeJoinClick = await evalExpr("return window.location.href;");
    await evalExpr(`
      const joinBadge = document.querySelector('a[aria-label="Join Natural Sciences Club"]');
      if (joinBadge) joinBadge.click();
    `);
    await sleep(500);
    const urlAfterJoinClick = await evalExpr("return window.location.href;");
    console.log(`URL before click: ${urlBeforeJoinClick}`);
    console.log(`URL after click:  ${urlAfterJoinClick}`);
    assert(!urlAfterJoinClick.includes("/join") && !urlAfterJoinClick.includes("/be-a-member"), "Navigation to /join should have been blocked!");

    // Check warning message
    const warningActiveAfterJoin = await evalExpr(`
      const note = document.querySelector('#sofa p');
      return note ? note.textContent : '';
    `);
    console.log(`Dialogue after Join attempt: "${warningActiveAfterJoin}"`);
    assert(warningActiveAfterJoin.includes("Wait!") || warningActiveAfterJoin.includes("put the pillows back"), "Warning note did not activate on Join attempt!");

    // Attempt 2: Try to click "Start Here" or "Welcome" in TopNavigation while messy
    console.log("5. Attempting to click 'Welcome' nav sticker while sofa is messy...");
    const scrollYBeforeNav = await evalExpr("return window.scrollY;");
    await evalExpr(`
      const welcomeLink = document.querySelector('a[href="/#welcome"]');
      if (welcomeLink) welcomeLink.click();
    `);
    await sleep(600);
    const scrollYAfterNav = await evalExpr("return window.scrollY;");
    console.log(`ScrollY before: ${scrollYBeforeNav}, ScrollY after: ${scrollYAfterNav}`);
    assert(Math.abs(scrollYAfterNav - scrollYBeforeNav) < 30, "Scroll should have stayed locked on The Sofa!");

    // 6. Restore the pillow to normal (press Escape on pillow)
    console.log("6. Restoring pillow to normal position (Escape)...");
    await evalExpr(`
      const p1 = document.querySelector('[aria-label*="Flower-grid cushion"]');
      p1.focus();
      p1.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    `);
    await sleep(800);

    const dialogAfterRestore = await evalExpr(`
      const note = document.querySelector('#sofa p');
      return note ? note.textContent : '';
    `);
    console.log(`Dialogue after restoring pillow: "${dialogAfterRestore}"`);
    assert(dialogAfterRestore.includes("Thank you") || dialogAfterRestore === "", "Character should thank user when sofa is restored");

    // 7. Verify navigation is now unblocked
    console.log("7. Testing navigation to /join after sofa is clean...");
    await evalExpr(`
      const joinBadge = document.querySelector('a[aria-label="Join Natural Sciences Club"]');
      if (joinBadge) joinBadge.click();
    `);
    await sleep(1000);
    const urlAfterCleanJoin = await evalExpr("return window.location.href;");
    console.log(`URL after clicking Join on clean sofa: ${urlAfterCleanJoin}`);
    assert(urlAfterCleanJoin.includes("/join") || urlAfterCleanJoin.includes("/be-a-member"), "Navigation to /join should succeed when sofa is clean!");

    console.log("🎉 ALL SOFA NAVIGATION LOCK TESTS PASSED PERFECTLY!");
  } finally {
    if (ws) ws.close();
    edge.kill();
    try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}
  }
}

main().catch((err) => {
  console.error("❌ Test failed:", err);
  process.exit(1);
});

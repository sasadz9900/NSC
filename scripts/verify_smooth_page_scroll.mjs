import { spawn, execSync } from 'node:child_process';
import assert from 'node:assert/strict';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  console.log("=== STARTING SMOOTH SCROLL PAGE SWITCHING VERIFICATION ===");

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

    // Initial position should be at top (0)
    const initialY = await evalExpr("return window.scrollY;");
    const reducedMotion = await evalExpr("return window.matchMedia('(prefers-reduced-motion: reduce)').matches;");
    console.log(`Initial scrollY: ${initialY}, prefersReducedMotion: ${reducedMotion}`);
    assert(initialY < 50, "Expected initial scroll position at top");

    // 2. Click "The Sofa" in TopNavigation and monitor scroll trajectory over time
    console.log("2. Clicking 'The Sofa' nav item and tracking scroll animation frames...");
    await evalExpr(`
      const sofaLink = document.querySelector('a[href="/#sofa"]');
      if (sofaLink) sofaLink.click();
    `);

    // Sample scrollY at 100ms, 250ms, 450ms, 900ms to verify progressive smooth animation
    await sleep(120);
    const yAt120 = await evalExpr("return window.scrollY;");
    await sleep(200);
    const yAt320 = await evalExpr("return window.scrollY;");
    await sleep(250);
    const yAt570 = await evalExpr("return window.scrollY;");
    await sleep(400);
    const yFinal = await evalExpr("return window.scrollY;");

    console.log(`Trajectory: 0 -> ${yAt120} -> ${yAt320} -> ${yAt570} -> ${yFinal}`);

    // Verify it is progressively moving (smooth animated trajectory)
    assert(yAt120 > initialY, "Animation should have started moving forward at 120ms");
    assert(yAt320 > yAt120, "Animation should have progressed further at 320ms");
    assert(yAt570 > yAt320, "Animation should have progressed further at 570ms");
    assert(yFinal >= yAt570, "Animation should reach or approach final target");
    console.log("✅ Smooth progressive scroll animation confirmed for 'The Sofa'!");

    // 3. Click "Welcome" (previous section) and verify smooth backward scroll animation
    console.log("3. Clicking 'Welcome' nav item to test smooth reverse scroll...");
    const yBeforeWelcome = await evalExpr("return window.scrollY;");
    await evalExpr(`
      const welcomeLink = document.querySelector('a[href="/#welcome"]');
      if (welcomeLink) welcomeLink.click();
    `);

    await sleep(150);
    const yWelcomeMid = await evalExpr("return window.scrollY;");
    await sleep(650);
    const yWelcomeFinal = await evalExpr("return window.scrollY;");

    console.log(`Reverse Trajectory: ${yBeforeWelcome} -> ${yWelcomeMid} -> ${yWelcomeFinal}`);
    assert(yWelcomeMid < yBeforeWelcome, "Should be smoothly scrolling upwards");
    assert(yWelcomeFinal < yWelcomeMid, "Should smoothly reach Welcome section");
    console.log("✅ Smooth reverse scroll animation confirmed!");

    // 4. Test in-page Hero "Start the Journey" / Sign button smooth scroll
    console.log("4. Scrolling to top and testing Hero 'Start the Journey' button...");
    await evalExpr("window.scrollTo(0, 0);");
    await sleep(400);

    await evalExpr(`
      const signBtn = document.querySelector('button[type="button"] span')?.parentElement;
      if (signBtn) signBtn.click();
    `);

    await sleep(200);
    const yHeroScrollMid = await evalExpr("return window.scrollY;");
    await sleep(600);
    const yHeroScrollFinal = await evalExpr("return window.scrollY;");

    console.log(`Hero Click Trajectory: 0 -> ${yHeroScrollMid} -> ${yHeroScrollFinal}`);
    assert(yHeroScrollMid > 50, "Hero button should initiate smooth animation");
    assert(yHeroScrollFinal > yHeroScrollMid, "Hero button should complete smooth animation to Welcome");
    console.log("✅ Hero section smooth page switch confirmed!");

    console.log("🎉 ALL SMOOTH SCROLL PAGE SWITCHING TESTS PASSED PERFECTLY!");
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

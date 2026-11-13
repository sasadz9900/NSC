import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const ARTIFACT_DIR = "C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd";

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

async function verifyAll() {
  console.log("=== STARTING FULL END-TO-END NSC VERIFICATION ===");
  await waitForServer('http://localhost:3000');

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
    await sleep(1400);
    const res = await fetch('http://127.0.0.1:9222/json');
    const tabs = await res.json();
    const pageTab = tabs.find(
      (t) => t.type === 'page' && !t.url.startsWith('chrome-extension://') && t.webSocketDebuggerUrl
    );
    assert(pageTab, 'Could not find remote debugging tab');

    ws = new WebSocket(pageTab.webSocketDebuggerUrl);
    await new Promise((r) => { ws.onopen = r; });

    let msgId = 1;
    const pending = new Map();
    const httpErrors = [];
    const loadedImageUrls = new Set();
    const consoleErrors = [];

    ws.onmessage = (e) => {
      const d = JSON.parse(e.data);
      if (d.id && pending.has(d.id)) {
        pending.get(d.id)(d.result);
        pending.delete(d.id);
      } else if (d.method === 'Network.responseReceived') {
        const { response } = d.params;
        if (response.status >= 400 && response.url.includes('localhost:3000')) {
          httpErrors.push(`${response.status} ${response.url}`);
        }
        if (response.url.includes('/assets/nsc/')) {
          loadedImageUrls.add(`${response.status} ${new URL(response.url).pathname}`);
        }
      } else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') {
        consoleErrors.push(JSON.stringify(d.params.args));
      } else if (d.method === 'Runtime.exceptionThrown') {
        consoleErrors.push(d.params.exceptionDetails?.text || 'Uncaught exception');
      }
    };

    const send = (method, params = {}) => {
      const id = msgId++;
      return new Promise((resolve) => {
        pending.set(id, resolve);
        ws.send(JSON.stringify({ id, method, params }));
      });
    };

    const evalExpr = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true });
      return r?.result?.value;
    };

    await send('Page.enable');
    await send('Network.enable');
    await send('Network.setCacheDisabled', { cacheDisabled: true });
    await send('Runtime.enable');
    await send('Page.navigate', { url: 'http://localhost:3000' });
    await sleep(2200);

    // 1. Verify Top Header + Hero Section intact
    const header = await evalExpr(`(() => {
      const logo = document.querySelector('header img[src*="nsc-logo"]');
      const join = document.querySelector('header img[src*="join-us"]');
      return {
        logoOk: Boolean(logo && logo.complete && logo.naturalWidth > 0),
        joinOk: Boolean(join && join.complete && join.naturalWidth > 0),
      };
    })()`);
    console.log("1. Top Header Check:", header);
    assert(header.logoOk && header.joinOk, 'TopHeader images failed to load');

    // Hero cursor tracking check
    for (const [label, x, y, expectedPose] of [
      ['Far-Left', 100, 450, null],
      ['Down-Sign', 960, 780, -10],
      ['Far-Right', 1820, 450, null],
    ]) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await sleep(350);
      const stats = await evalExpr(`window.__NSC_PERF__?.getStats()`);
      console.log(`   Hero cursor ${label}: pose=${stats?.currentPose}`);
      if (expectedPose !== null) {
        assert.equal(stats?.currentPose, expectedPose, `Expected down gaze ${expectedPose}`);
      }
    }

    // 2. Scroll cleanly into #welcome via Start the Journey sign & confirm NO auto-played greeting/bubble
    await evalExpr(`document.querySelector("button[aria-label='Start the Journey']")?.click()`);
    await sleep(1400);
    await evalExpr(`document.getElementById("welcome")?.scrollIntoView({ behavior: "instant", block: "start" })`);
    await sleep(600);

    const initialWelcomeState = await evalExpr(`(() => {
      const bubbleDesktop = document.querySelector('[data-testid="welcome-speech-bubble-desktop"]');
      const bubbleMobile = document.querySelector('[data-testid="welcome-speech-bubble-mobile"]');
      const resetBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Reset'));
      const girlImg = document.querySelector('[data-testid="nsc-girl-desktop"] img');
      return {
        bubbleHiddenInitially: !bubbleDesktop && !bubbleMobile,
        resetButtonRemoved: !resetBtn,
        girlSrc: girlImg?.getAttribute('src'),
      };
    })()`);
    console.log("2. Initial #welcome State (No Autoplay, Idle Girl, No Reset):", initialWelcomeState);
    assert(initialWelcomeState.bubbleHiddenInitially, 'Speech bubble must stay hidden before clicking Wooden Sign');
    assert(initialWelcomeState.resetButtonRemoved, 'Reset Layout button must be removed');
    assert(initialWelcomeState.girlSrc?.includes('idle.webp'), 'Initial girl must show clean idle.webp');

    // 3. Test Non-Wooden-Sign elements are strictly stationary and do NOT trigger greeting
    await evalExpr(`(() => {
      document.querySelector('[data-testid="nsc-girl-desktop"]')?.click();
    })()`);
    await sleep(250);
    const afterGirlClickBubble = await evalExpr(`Boolean(document.querySelector('[data-testid="welcome-speech-bubble-desktop"]'))`);
    assert.equal(afterGirlClickBubble, false, 'Clicking NSC Girl directly must NOT trigger greeting');

    // 4. Click Wooden Hanging Sign -> Swing + Wave + Greeting Speech Bubble + Replayability
    const signBoxBefore = await evalExpr(`(() => {
      const b = document.querySelector('[data-testid="wooden-sign-desktop"]')?.getBoundingClientRect();
      return b ? { left: b.left, top: b.top, width: b.width, height: b.height } : null;
    })()`);
    await evalExpr(`document.querySelector('[data-testid="wooden-sign-desktop"]')?.click()`);
    await sleep(280);
    const activeMidCheck = await evalExpr(`(() => {
      const sign = document.querySelector('[data-testid="wooden-sign-desktop"]');
      const girlImg = document.querySelector('[data-testid="nsc-girl-desktop"] img');
      const bubble = document.querySelector('[data-testid="welcome-speech-bubble-desktop"]');
      const br = bubble?.getBoundingClientRect();
      return {
        signTransform: sign?.style.transform || '',
        girlSrc: girlImg?.getAttribute('src') || '',
        bubbleText: bubble?.textContent?.trim() || '',
        bubbleRect: br ? { left: br.left, top: br.top, right: br.right, bottom: br.bottom } : null,
      };
    })()`);
    await sleep(1100);
    const activeLateWaveSrc = await evalExpr(`document.querySelector('[data-testid="nsc-girl-desktop"] img')?.getAttribute('src')`);
    console.log("3. Wooden Sign Clicked (Mid-Wave):", {
      ...activeMidCheck,
      lateWaveSrc: activeLateWaveSrc,
    });
    assert(activeMidCheck.signTransform.includes('rotate('), 'Wooden sign did not rotate on click');
    assert(activeMidCheck.girlSrc.includes('wave_') || activeLateWaveSrc?.includes('wave_'), 'Girl did not switch to wave frames');
    assert(activeLateWaveSrc !== initialWelcomeState.girlSrc, 'Girl stayed frozen on idle.webp');
    assert(activeMidCheck.bubbleText.includes("I'm so happy you're here"), 'Speech bubble missing exact text');

    // Wait for full ~5s cycle completion & confirm clean settle back to idle.webp + replayable!
    await sleep(4200);
    const settledState = await evalExpr(`(() => {
      const sign = document.querySelector('[data-testid="wooden-sign-desktop"]');
      const b = sign?.getBoundingClientRect();
      const girlSrc = document.querySelector('[data-testid="nsc-girl-desktop"] img')?.getAttribute('src');
      return {
        girlSrc,
        signTransform: sign?.style.transform || '',
        leftShift: b ? Math.abs(b.left - (${signBoxBefore.left})) : 999,
        topShift: b ? Math.abs(b.top - (${signBoxBefore.top})) : 999,
      };
    })()`);
    console.log("4. Post-Greeting Settle & Stationary Anchor:", settledState);
    assert(settledState.girlSrc?.includes('idle.webp'), 'Girl did not return cleanly to idle pose');
    assert(settledState.leftShift < 2 && settledState.topShift < 2, 'Wooden sign drifted from fixed anchor');

    // Replayability click test!
    await evalExpr(`document.querySelector('[data-testid="wooden-sign-desktop"]')?.click()`);
    await sleep(300);
    const replaySrc = await evalExpr(`document.querySelector('[data-testid="nsc-girl-desktop"] img')?.getAttribute('src')`);
    console.log("5. Replayability After Completion:", { replaySrc });
    assert(replaySrc?.includes('wave_'), 'Wooden sign click could not replay greeting after completion');
    await sleep(5100);

    // 5. Verify ALL 7 Viewports (4 Mobile Targets + 3 Desktop Targets) + Visual Screenshots
    const viewports = [
      { name: '1920x1080', width: 1920, height: 1080, mobile: false, signTestId: 'wooden-sign-desktop', stageTestId: 'welcome-desktop-stage', girlTestId: 'nsc-girl-desktop', bubbleTestId: 'welcome-speech-bubble-desktop' },
      { name: '1778x889', width: 1778, height: 889, mobile: false, signTestId: 'wooden-sign-desktop', stageTestId: 'welcome-desktop-stage', girlTestId: 'nsc-girl-desktop', bubbleTestId: 'welcome-speech-bubble-desktop' },
      { name: '1366x768', width: 1366, height: 768, mobile: false, signTestId: 'wooden-sign-desktop', stageTestId: 'welcome-desktop-stage', girlTestId: 'nsc-girl-desktop', bubbleTestId: 'welcome-speech-bubble-desktop' },
      { name: '390x844', width: 390, height: 844, mobile: true, signTestId: 'wooden-sign-mobile', stageTestId: 'welcome-mobile-stage', girlTestId: 'nsc-girl-mobile', bubbleTestId: 'welcome-speech-bubble-mobile' },
      { name: '375x812', width: 375, height: 812, mobile: true, signTestId: 'wooden-sign-mobile', stageTestId: 'welcome-mobile-stage', girlTestId: 'nsc-girl-mobile', bubbleTestId: 'welcome-speech-bubble-mobile' },
      { name: '393x873', width: 393, height: 873, mobile: true, signTestId: 'wooden-sign-mobile', stageTestId: 'welcome-mobile-stage', girlTestId: 'nsc-girl-mobile', bubbleTestId: 'welcome-speech-bubble-mobile' },
      { name: '430x932', width: 430, height: 932, mobile: true, signTestId: 'wooden-sign-mobile', stageTestId: 'welcome-mobile-stage', girlTestId: 'nsc-girl-mobile', bubbleTestId: 'welcome-speech-bubble-mobile' },
    ];

    for (const vp of viewports) {
      await send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: vp.mobile ? 2 : 1,
        mobile: vp.mobile,
      });
      await sleep(300);
      await evalExpr(`document.getElementById("welcome")?.scrollIntoView({ behavior: "instant", block: "start" })`);
      await sleep(500);

      // Click sign so screenshot captures active wave + visible speech bubble on EVERY viewport!
      await evalExpr(`document.querySelector('[data-testid="${vp.signTestId}"]')?.click()`);
      await sleep(1100);

      const vpCheck = await evalExpr(`(() => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const docOverflowX = document.documentElement.scrollWidth > vw + 1;
        const welcome = document.getElementById("welcome");
        const wr = welcome?.getBoundingClientRect();
        const stage = document.querySelector('[data-testid="${vp.stageTestId}"]');
        const sr = stage?.getBoundingClientRect();
        const girl = document.querySelector('[data-testid="${vp.girlTestId}"]');
        const gr = girl?.getBoundingClientRect();
        const bubble = document.querySelector('[data-testid="${vp.bubbleTestId}"]');
        const br = bubble?.getBoundingClientRect();
        const sign = document.querySelector('[data-testid="${vp.signTestId}"]');
        const signR = sign?.getBoundingClientRect();

        // Check every visible image in welcome stage loaded cleanly (naturalWidth > 0)
        const visibleImgs = Array.from(stage?.querySelectorAll('img') || []).filter((el) => el.offsetParent !== null);
        const brokenImgs = visibleImgs
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.getAttribute('src'));

        return {
          vw,
          vh,
          docOverflowX,
          welcomeFillsViewportHeight: wr ? wr.height >= vh - 2 : false,
          brokenImgs,
          imgCount: visibleImgs.length,
          girlInsideViewport: gr ? (gr.left >= -2 && gr.right <= vw + 2 && gr.top >= 0 && gr.bottom <= vh + 4) : false,
          bubbleVisibleAndInside: br ? (br.left >= 0 && br.right <= vw && br.top >= 0 && br.bottom <= vh) : false,
          signTapAreaOk: signR ? (signR.width >= 90 && signR.height >= 90 && signR.right <= vw + 2) : false,
          stageWidth: sr?.width,
          stageHeight: sr?.height,
        };
      })()`);

      const shot = await send('Page.captureScreenshot', { format: 'png' });
      const shotPath = `${ARTIFACT_DIR}/proof_final_${vp.name}.png`;
      fs.writeFileSync(shotPath, Buffer.from(shot.data, 'base64'));
      console.log(`6. Viewport ${vp.name}:`, vpCheck, `-> saved proof_final_${vp.name}.png`);

      assert.equal(vpCheck.docOverflowX, false, `Horizontal overflow detected at ${vp.name}`);
      assert.equal(vpCheck.brokenImgs.length, 0, `Broken images at ${vp.name}: ${vpCheck.brokenImgs.join(', ')}`);
      assert(vpCheck.welcomeFillsViewportHeight, `Black strip / short welcome height at ${vp.name}`);
      assert(vpCheck.girlInsideViewport, `NSC Girl clipped outside viewport at ${vp.name}`);
      assert(vpCheck.bubbleVisibleAndInside, `Speech bubble missing or outside viewport at ${vp.name}`);
      assert(vpCheck.signTapAreaOk, `Wooden sign tap area too small/clipped at ${vp.name}`);

      await sleep(4200);
    }

    console.log("\nNetwork Assets Summary:", Array.from(loadedImageUrls).sort());
    assert.equal(httpErrors.length, 0, `HTTP errors detected: ${httpErrors.join('; ')}`);
    assert.equal(consoleErrors.length, 0, `Console errors detected: ${consoleErrors.join('; ')}`);
    console.log("\n=== ALL VERIFICATIONS PASSED 100% ===");
  } finally {
    if (ws) ws.close();
    edge.kill();
    try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}
  }
}

verifyAll().catch((err) => {
  console.error("VERIFICATION FAILED:", err);
  process.exit(1);
});

import { spawn, execSync } from 'node:child_process';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runBenchmark(mode, label, description) {
  console.log(`\n================================================================`);
  console.log(`BENCHMARK: CONDITION ${mode} — ${label}`);
  console.log(`Description: ${description}`);
  console.log(`================================================================`);

  const edgeProc = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--disable-gpu-vsync',
    '--window-size=1920,1080',
    'about:blank'
  ]);
  edgeProc.on('error', (err) => console.error("Edge spawn error:", err));

  await sleep(1500);

  const res = await fetch('http://127.0.0.1:9222/json');
  const tabs = await res.json();
  const pageTab = tabs.find(t => t.type === 'page' && !t.url.startsWith('chrome-extension://') && t.webSocketDebuggerUrl);

  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  let msgId = 1;
  const pending = new Map();

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.id && pending.has(data.id)) {
      pending.get(data.id)(data.result);
      pending.delete(data.id);
    }
  };

  await new Promise((resolve) => { ws.onopen = resolve; });
  const send = (method, params = {}) => {
    const id = msgId++;
    return new Promise((resolve) => {
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  };

  await send('Page.enable');
  await send('Runtime.enable');

  console.log(`Navigating to http://localhost:3000/?perf=true&mode=${mode}&motion=force ...`);
  await send('Page.navigate', { url: `http://localhost:3000/?perf=true&mode=${mode}&motion=force` });

  // Wait for assets to decode and canvas to initialize
  console.log("Waiting for asset pre-decoding and GPU cache warming...");
  let ready = false;
  for (let i = 0; i < 30; i++) {
    await sleep(250);
    const check = await send('Runtime.evaluate', {
      expression: '!!window.__NSC_PERF__',
      returnByValue: true
    });
    if (check.result?.value) {
      ready = true;
      break;
    }
  }

  if (!ready) {
    console.error("Window perf object not initialized!");
    ws.close();
    try { execSync('taskkill /f /im msedge.exe'); } catch {}
    return null;
  }

  // Allow extra settling time
  await sleep(1000);

  // Reset performance counters before rapid cursor stress test
  await send('Runtime.evaluate', {
    expression: 'window.__NSC_PERF__.reset()'
  });

  console.log("Executing 5-second rapid cursor sweep stress test (120 input dispatches/sec)...");
  const testDurationMs = 5000;
  const startTime = Date.now();
  let sweepStep = 0;

  while (Date.now() - startTime < testDurationMs) {
    // Generate sweeping sinusoidal cursor movement from left (150px) to right (1770px)
    sweepStep += 0.08;
    const normX = 0.5 + 0.45 * Math.sin(sweepStep);
    const clientX = Math.round(normX * 1920);

    await send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: clientX,
      y: 300,
    });

    await sleep(8); // ~125 Hz pointer events
  }

  // Collect final measurements
  const statsRes = await send('Runtime.evaluate', {
    expression: 'JSON.stringify(window.__NSC_PERF__.getStats())',
    returnByValue: true
  });

  const stats = JSON.parse(statsRes.result?.value || '{}');

  console.log(`\nMeasured Results for Condition ${mode} (${label}):`);
  console.log(`  - Frame Rate:            ${stats.fps} FPS`);
  console.log(`  - Average Frame Time:    ${stats.avgFrameTime} ms`);
  console.log(`  - Frame-Time Variance:   ±${stats.frameTimeVariance} ms`);
  console.log(`  - Total Frames Rendered: ${stats.totalFrames}`);
  console.log(`  - Dropped Frames (>19ms):${stats.droppedFrames}`);
  console.log(`  - Average Draw Duration: ${stats.avgDrawDuration} ms`);
  console.log(`  - Last Draw Duration:    ${stats.lastDrawDuration} ms`);
  console.log(`  - Pose Switches:         ${stats.poseSwitches}`);
  console.log(`  - Pre-decode Duration:   ${stats.decodeDurationMs} ms`);

  ws.close();
  try { execSync('taskkill /f /im msedge.exe'); } catch {}

  return {
    condition: mode,
    label,
    fps: stats.fps,
    avgFrameTimeMs: stats.avgFrameTime,
    varianceMs: stats.frameTimeVariance,
    droppedFrames: stats.droppedFrames,
    totalFrames: stats.totalFrames,
    avgDrawDurationMs: stats.avgDrawDuration,
    poseSwitches: stats.poseSwitches,
    decodeDurationMs: stats.decodeDurationMs,
  };
}

async function runBenchmarkSuite() {
  console.log("================================================================");
  console.log("NATURAL SCIENCES CLUB (NSC) — REAL CHROMIUM PERFORMANCE PROFILING");
  console.log("================================================================");

  const suite = [
    {
      mode: 'A',
      label: 'Static PNG Character',
      description: 'Single static PNG cutout without canvas loop. Baseline control.'
    },
    {
      mode: 'B',
      label: '1-Frame Canvas Loop (60 FPS)',
      description: 'Canvas rendering a single static preloaded WebP frame on every rAF.'
    },
    {
      mode: 'C',
      label: '7-Pose Legacy Sequence',
      description: 'Canvas tracking cursor across 7 discrete poses (-3 to +3). Snap stepping.'
    },
    {
      mode: 'D',
      label: '37-Dense Pose Sequence + Optimizations',
      description: '37 real extracted source poses with continuous spring lerp + dirty checking.'
    }
  ];

  const results = [];

  for (const item of suite) {
    try {
      const res = await runBenchmark(item.mode, item.label, item.description);
      if (res) results.push(res);
      await sleep(1500);
    } catch (err) {
      console.error(`Error benchmarking ${item.mode}:`, err);
    }
  }

  console.log("\n\n================================================================");
  console.log("FINAL COMPARATIVE BENCHMARK SUMMARY TABLE");
  console.log("================================================================");
  console.table(results);
}

runBenchmarkSuite();

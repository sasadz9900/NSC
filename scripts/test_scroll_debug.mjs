import { spawn, execSync } from 'node:child_process';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function testDebug() {
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch { }

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'http://localhost:3000',
  ]);

  await new Promise(r => setTimeout(r, 2500));
  const res = await fetch('http://127.0.0.1:9222/json');
  const tabs = await res.json();
  const pageTab = tabs.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  let id = 1;
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const curId = id++;
    const handler = (event) => {
      const d = JSON.parse(event.data);
      if (d.id === curId) {
        ws.removeEventListener('message', handler);
        if (d.error) reject(d.error);
        else resolve(d.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });

  await send('Runtime.enable');
  await send('Page.enable');

  const evalCode = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r.result?.value;
  };

  const debugInfo = await evalCode(`(() => {
    return {
      prefersReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      scrollY: window.scrollY,
      htmlScrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
      bodyScrollBehavior: getComputedStyle(document.body).scrollBehavior
    };
  })()`);

  console.log('Debug info:', debugInfo);

  // Now let's test clicking the link and see what events happen
  const clickTest = await evalCode(`(async () => {
    const logs = [];
    const a = document.querySelector('a[href="#welcome"]');
    if (!a) return { error: 'link not found' };

    let frameCount = 0;
    const startY = window.scrollY;
    
    // Listen to scroll events
    const onScroll = () => {
      logs.push({ type: 'scroll', y: window.scrollY, t: performance.now() });
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    // Click link
    a.click();

    // Sample for 800ms
    const start = performance.now();
    while (performance.now() - start < 800) {
      await new Promise(r => requestAnimationFrame(r));
      frameCount++;
    }

    window.removeEventListener('scroll', onScroll);
    return {
      startY,
      endY: window.scrollY,
      scrollEventsCount: logs.length,
      sampleScrollEvents: logs.slice(0, 10),
      frameCount
    };
  })()`);

  console.log('Click test result:', JSON.stringify(clickTest, null, 2));

  try { ws.close(); } catch { }
  try { edge.kill(); } catch { }
}

testDebug().catch(console.error);

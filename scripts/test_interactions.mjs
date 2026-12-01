import { spawn, execSync } from 'node:child_process';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function testInteractions() {
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'http://localhost:3000'
  ]);

  await new Promise(r => setTimeout(r, 2200));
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

  await send('Page.enable');
  await send('Runtime.evaluate', { expression: "document.getElementById('sofa').scrollIntoView({behavior: 'instant'})" });
  await new Promise(r => setTimeout(r, 1000));

  // Test 1: Lamp toggle
  console.log('Testing lamp toggle...');
  const lampBefore = await send('Runtime.evaluate', { expression: "document.querySelector('button[aria-label=\"Toggle the hanging lamp\"]').getAttribute('aria-pressed')" });
  console.log('Lamp aria-pressed before click:', lampBefore.result.value);

  await send('Runtime.evaluate', { expression: "document.querySelector('button[aria-label=\"Toggle the hanging lamp\"]').click()" });
  await new Promise(r => setTimeout(r, 600));

  const lampAfter = await send('Runtime.evaluate', { expression: "document.querySelector('button[aria-label=\"Toggle the hanging lamp\"]').getAttribute('aria-pressed')" });
  console.log('Lamp aria-pressed after click:', lampAfter.result.value);

  // Test 2: Pillows presence
  const pillows = await send('Runtime.evaluate', { expression: "document.querySelectorAll('#sofa [data-draggable-pillow=\"true\"]').length" });
  console.log('Total draggable pillows found:', pillows.result.value);

  // Test 3: Navigation buttons
  const navBtns = await send('Runtime.evaluate', { expression: "document.querySelectorAll('#sofa button[aria-label*=\"Welcome\"], #sofa button[aria-label*=\"Continue\"]').length" });
  console.log('Navigation buttons found:', navBtns.result.value);

  ws.close();
  edge.kill();
  console.log('Interaction test completed successfully.');
}

testInteractions().catch(console.error);

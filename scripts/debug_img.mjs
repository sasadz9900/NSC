import { spawn, execSync } from 'node:child_process';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function run() {
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}
  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);
  await new Promise(r => setTimeout(r, 1600));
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
  await send('Network.enable');

  ws.addEventListener('message', (event) => {
    const d = JSON.parse(event.data);
    if (d.method === 'Network.responseReceived') {
      const resp = d.params.response;
      if (resp.status >= 400) {
        console.log('FAILED REQUEST:', resp.status, resp.url);
      }
    }
  });

  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 3500));

  const imgInfo = await send('Runtime.evaluate', {
    expression: `JSON.stringify(Array.from(document.querySelectorAll('#break-time img')).map(i => ({
      src: i.src,
      complete: i.complete,
      naturalWidth: i.naturalWidth,
      naturalHeight: i.naturalHeight,
      w: i.offsetWidth,
      h: i.offsetHeight
    })), null, 2)`
  });
  console.log('Images in #break-time:\n', imgInfo.result.value);

  ws.close();
  try { edge.kill(); } catch {}
}

run().catch(console.error);

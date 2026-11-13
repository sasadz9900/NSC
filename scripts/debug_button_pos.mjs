import { spawn, execSync } from 'node:child_process';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

async function run() {
  try { execSync('taskkill /f /im msedge.exe'); } catch {}
  const edge = spawn(EDGE_PATH, [
    '--headless=new', '--remote-debugging-port=9222', '--remote-allow-origins=*', '--window-size=1920,1080', 'http://localhost:3000'
  ]);
  await new Promise(r => setTimeout(r, 1500));
  const res = await fetch('http://127.0.0.1:9222/json');
  const tabs = await res.json();
  const pageTab = tabs.find(t => t.type === 'page' && !t.url.startsWith('chrome-extension://') && t.webSocketDebuggerUrl);
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  const evalExp = (exp) => new Promise((resolve) => {
    const id = Math.floor(Math.random() * 100000);
    const handler = (e) => {
      const d = JSON.parse(e.data);
      if (d.id === id) {
        ws.removeEventListener('message', handler);
        resolve(d.result?.result?.value);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: exp, returnByValue: true } }));
  });

  await new Promise(r => setTimeout(r, 1500));

  const elemAtPoint = await evalExp('JSON.stringify(document.elementFromPoint(960, 650)?.outerHTML?.slice(0, 200))');
  console.log('Element at point (960, 650):', elemAtPoint);

  ws.close();
  try { execSync('taskkill /f /im msedge.exe'); } catch {}
}

run();

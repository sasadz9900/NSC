import { spawn, execSync } from 'node:child_process';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

async function check() {
  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    'http://localhost:3000'
  ]);
  await new Promise(r => setTimeout(r, 1500));
  const res = await fetch('http://127.0.0.1:9222/json');
  const tabs = await res.json();
  const pageTab = tabs.find(t => t.type === 'page' && !t.url.startsWith('chrome-extension://') && t.webSocketDebuggerUrl);
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);

  ws.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.result?.result?.value !== undefined) {
      console.log(`[ID ${d.id}]`, d.result.result.value);
    }
    if (d.method === 'Runtime.consoleAPICalled') {
      console.log("[CONSOLE]", d.params.type, d.params.args?.map(a => a.value));
    }
    if (d.method === 'Runtime.exceptionThrown') {
      console.log("[EXCEPTION]", d.params.exceptionDetails);
    }
  };

  ws.send(JSON.stringify({ id: 1, method: 'Runtime.enable' }));
  ws.send(JSON.stringify({ id: 2, method: 'Network.enable' }));

  // Poll for 10 seconds every 500ms
  for (let sec = 1; sec <= 10; sec++) {
    await new Promise(r => setTimeout(r, 1000));
    ws.send(JSON.stringify({
      id: 10 + sec,
      method: 'Runtime.evaluate',
      params: {
        expression: 'window.__NSC_PERF__?.getStats()?.isLoaded',
        returnByValue: true
      }
    }));
  }

  // Final check
  ws.send(JSON.stringify({
    id: 99,
    method: 'Runtime.evaluate',
    params: {
      expression: 'JSON.stringify(window.__NSC_PERF__?.getStats())',
      returnByValue: true
    }
  }));

  await new Promise(r => setTimeout(r, 1000));
  ws.close();
  try { execSync('taskkill /f /im msedge.exe'); } catch {}
}

check();

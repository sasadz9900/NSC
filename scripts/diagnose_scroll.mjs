import { spawn, execSync } from 'node:child_process';

async function main() {
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', [
    '--headless=new', '--remote-debugging-port=9235', '--remote-allow-origins=*', '--window-size=1920,1080', 'about:blank'
  ]);
  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9235/json')).json();
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let id = 1;
  const send = (m, p={}) => new Promise(res => {
    const cid = id++;
    const h = e => { const d = JSON.parse(e.data); if (d.id === cid) { ws.removeEventListener('message', h); res(d.result); } };
    ws.addEventListener('message', h);
    ws.send(JSON.stringify({ id: cid, method: m, params: p }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 3000));
  const evalCode = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.value;
  
  const info = await evalCode(`(() => {
    const ids = ['hero', 'welcome', 'sofa', 'break-time', 'pink-hope'];
    const header = document.querySelector('header');
    return {
      headerHeight: header ? header.getBoundingClientRect().height : 0,
      sections: ids.map(id => {
        const el = document.getElementById(id);
        if (!el) return { id, missing: true };
        const r = el.getBoundingClientRect();
        return { id, top: r.top + window.scrollY, height: r.height };
      })
    };
  })()`);
  console.log('Layout Info:', JSON.stringify(info, null, 2));

  for (const href of ['/#welcome', '/#sofa', '/#break-time', '/#pink-hope', '/#start-here']) {
    await evalCode(`document.querySelector('a[href="${href}"]').click()`);
    await new Promise(r => setTimeout(r, 1200));
    const state = await evalCode(`({
      scrollY: window.scrollY,
      hash: window.location.hash,
      sofaRectTop: document.getElementById('sofa')?.getBoundingClientRect().top,
      welcomeRectTop: document.getElementById('welcome')?.getBoundingClientRect().top,
      breakTimeRectTop: document.getElementById('break-time')?.getBoundingClientRect().top,
      pinkHopeRectTop: document.getElementById('pink-hope')?.getBoundingClientRect().top,
    })`);
    console.log('Clicked', href, '->', JSON.stringify(state));
  }
  ws.close();
  try { edge.kill(); } catch {}
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}
}
main().catch(console.error);

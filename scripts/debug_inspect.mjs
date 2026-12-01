async function run() {
  const res = await fetch('http://127.0.0.1:9222/json');
  const tabs = await res.json();
  const pageTab = tabs.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
  if (!pageTab) {
    console.log('No page tab found');
    return;
  }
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

  const rect = await send('Runtime.evaluate', {
    expression: "JSON.stringify(document.querySelector('#break-time [aria-label*=\"NSC Girl\"]')?.getBoundingClientRect())"
  });
  console.log('mascot rect:', rect.result.value);

  const images = await send('Runtime.evaluate', {
    expression: "JSON.stringify(Array.from(document.querySelectorAll('#break-time img')).map(img => ({src: img.src, w: img.clientWidth, h: img.clientHeight, complete: img.complete})))"
  });
  console.log('images:', images.result.value);
  ws.close();
}
run();

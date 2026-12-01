const res = await fetch('http://127.0.0.1:9222/json');
const tabs = await res.json();
const pageTab = tabs.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
if (!pageTab) { console.log('no pageTab'); process.exit(1); }
const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 1;
const send = (method, params = {}) => new Promise((resolve) => {
  const curId = id++;
  const handler = (e) => {
    const d = JSON.parse(e.data);
    if (d.id === curId) { ws.removeEventListener('message', handler); resolve(d.result); }
  };
  ws.addEventListener('message', handler);
  ws.send(JSON.stringify({ id: curId, method, params }));
});

const resVal = await send('Runtime.evaluate', {
  returnByValue: true,
  expression: `(() => {
    const sec = document.getElementById('our-achievements');
    const scrollContainer = sec.querySelector('.overflow-x-auto');
    const awards = Array.from(sec.querySelectorAll('div[aria-label]')).filter(el => {
      const lbl = el.getAttribute('aria-label') || '';
      return lbl.includes('Trophy') || lbl.includes('Cup') || lbl.includes('Award') || lbl.includes('Plaque');
    });
    return {
      scrollContainer: {
        clientWidth: scrollContainer.clientWidth,
        scrollWidth: scrollContainer.scrollWidth,
        scrollLeft: scrollContainer.scrollLeft,
      },
      awards: awards.map(a => {
        const r = a.getBoundingClientRect();
        return { label: a.getAttribute('aria-label'), x: r.x, y: r.y, width: r.width, height: r.height, right: r.right };
      })
    };
  })()`
});
console.log(JSON.stringify(resVal.value, null, 2));
ws.close();
process.exit(0);

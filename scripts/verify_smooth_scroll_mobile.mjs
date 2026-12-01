import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function runMobileTest() {
  console.log('=== Starting Mobile Smooth Scroll Verification (390x844) ===');
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch { }

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--window-size=390,844',
    'about:blank',
  ]);

  await new Promise(r => setTimeout(r, 2000));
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
  await send('DOM.enable');
  await send('Runtime.enable');

  const evalCode = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r.result?.value;
  };

  const captureScreenshot = async (filename) => {
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(shot.data, 'base64');
    const outPath = path.join(ARTIFACTS_DIR, filename);
    fs.writeFileSync(outPath, buffer);
    console.log(`Saved screenshot: ${filename} (${buffer.length} bytes)`);
  };

  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 3500));

  // Test mobile click to Achievements
  console.log('Mobile: Clicking #achievements...');
  await evalCode(`document.querySelector('a[href="#achievements"]').click()`);
  await new Promise(r => setTimeout(r, 1200));

  const mobileFinalY = await evalCode('window.scrollY');
  const mobileHash = await evalCode('window.location.hash');
  console.log(`Mobile scrollY: ${mobileFinalY}, hash: ${mobileHash}`);

  await captureScreenshot('proof_nav_scroll_mobile_achievements.png');

  // Test mobile click to Break Time
  console.log('Mobile: Clicking #break-time...');
  await evalCode(`document.querySelector('a[href="#break-time"]').click()`);
  await new Promise(r => setTimeout(r, 1200));

  const mobileBreakTimeY = await evalCode('window.scrollY');
  console.log(`Mobile scrollY: ${mobileBreakTimeY}`);

  await captureScreenshot('proof_nav_scroll_mobile_breaktime.png');

  try { ws.close(); } catch { }
  try { edge.kill(); } catch { }
  console.log('=== Mobile Test Finished ===');
}

runMobileTest().catch(console.error);

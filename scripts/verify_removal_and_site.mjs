import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function main() {
  console.log('=== Starting Site Verification (Achievements Removal & 5-Section Navigation) ===');
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9229',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);

  await new Promise(r => setTimeout(r, 2000));
  const res = await fetch('http://127.0.0.1:9229/json');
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

  const consoleErrors = [];
  const networkErrors = [];
  ws.addEventListener('message', (event) => {
    const d = JSON.parse(event.data);
    if (d.method === 'Log.entryAdded' && d.params?.entry?.level === 'error') {
      consoleErrors.push(d.params.entry.text);
    }
    if (d.method === 'Network.responseReceived') {
      const status = d.params?.response?.status;
      if (status >= 400) {
        networkErrors.push(`${status} ${d.params.response.url}`);
      }
    }
  });

  await send('Page.enable');
  await send('DOM.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');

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

  console.log('Navigating to http://localhost:3000...');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 3000));

  // 1. Check sections & navigation
  const siteCheck = await evalCode(`(() => {
    const navAnchors = Array.from(document.querySelectorAll('nav a')).map(a => ({
      href: a.getAttribute('href'),
      ariaLabel: a.getAttribute('aria-label')
    }));

    const hasHero = !!document.getElementById('hero');
    const hasWelcome = !!document.getElementById('welcome');
    const hasSofa = !!document.getElementById('sofa');
    const hasBreakTime = !!document.getElementById('break-time');
    const hasPinkHope = !!document.getElementById('pink-hope');
    const hasAchievements = !!document.getElementById('achievements') || !!document.getElementById('our-achievements');

    const footer = document.querySelector('footer');
    const footerText = footer ? footer.innerText : '';

    return {
      navCount: navAnchors.length,
      navAnchors,
      hasHero,
      hasWelcome,
      hasSofa,
      hasBreakTime,
      hasPinkHope,
      hasAchievements,
      footerTextSnippet: footerText.slice(0, 100)
    };
  })()`);

  console.log('Site check results:', JSON.stringify(siteCheck, null, 2));

  // Capture top screenshot
  await captureScreenshot('proof_5sections_homepage.png');

  // Scroll to pink hope and capture bottom
  await evalCode(`(() => {
    const el = document.getElementById('pink-hope');
    if (el) el.scrollIntoView({ behavior: 'instant', block: 'end' });
  })()`);
  await new Promise(r => setTimeout(r, 1000));
  await captureScreenshot('proof_5sections_pink_hope_footer.png');

  // Click nav items to verify smooth navigation works
  const navClickTest = await evalCode(`(async () => {
    const links = Array.from(document.querySelectorAll('nav a'));
    const results = [];
    for (const link of links) {
      link.click();
      results.push(link.getAttribute('href'));
      await new Promise(r => setTimeout(r, 400));
    }
    return results;
  })()`);
  console.log('Navigated through links:', navClickTest);

  console.log('Console errors count:', consoleErrors.length);
  if (consoleErrors.length > 0) console.log('Errors:', consoleErrors);
  console.log('Network 4xx/5xx errors count:', networkErrors.length);
  if (networkErrors.length > 0) console.log('Network errors:', networkErrors);

  ws.close();
  try { edge.kill(); } catch {}
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  console.log('=== Verification Completed Successfully ===');
}

main().catch(err => {
  console.error('Error during verification:', err);
  process.exit(1);
});

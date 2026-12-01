import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function main() {
  console.log('=== Starting Clean State Verification ===');
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9227',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);

  await new Promise(r => setTimeout(r, 2000));
  const res = await fetch('http://127.0.0.1:9227/json');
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

  // 1. Navigate to home
  console.log('Navigating to http://localhost:3000...');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 3000));

  // Inspect all sections on the site
  const siteAudit = await evalCode(`(() => {
    const hero = document.getElementById('hero') || document.getElementById('start-here');
    const welcome = document.getElementById('welcome');
    const sofa = document.getElementById('sofa');
    const breaktime = document.getElementById('break-time');
    const pinkhope = document.getElementById('pink-hope');
    const achievements = document.getElementById('our-achievements') || document.getElementById('achievements');
    const footer = document.querySelector('footer');
    const header = document.querySelector('header');

    // Check navigation items
    const navLinks = Array.from(document.querySelectorAll('header a')).map(a => ({
      href: a.getAttribute('href'),
      ariaLabel: a.getAttribute('aria-label') || a.innerText,
    }));

    // Check images in achievements
    const achSection = document.getElementById('our-achievements');
    const achImages = achSection ? Array.from(achSection.querySelectorAll('img')).map(i => i.src) : [];

    return {
      hasHero: !!hero,
      hasWelcome: !!welcome,
      hasSofa: !!sofa,
      hasBreakTime: !!breaktime,
      hasPinkHope: !!pinkhope,
      hasAchievements: !!achievements,
      hasFooter: !!footer,
      hasHeader: !!header,
      navLinksCount: navLinks.length,
      navLinks,
      achImagesCount: achImages.length,
      achImages,
    };
  })()`);

  console.log('Site Audit:', JSON.stringify(siteAudit, null, 2));

  // Capture Hero / Navigation View
  await captureScreenshot('proof_clean_state_hero.png');

  // Scroll down to Achievements anchor
  console.log('Scrolling to Achievements anchor...');
  await evalCode(`(() => {
    const el = document.getElementById('our-achievements');
    if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
  })()`);
  await new Promise(r => setTimeout(r, 1000));

  await captureScreenshot('proof_clean_state_achievements_empty.png');

  // Verify smooth scroll click on Our Achievements nav item
  console.log('Testing click on Achievements navigation icon...');
  await evalCode(`(() => {
    const achNav = Array.from(document.querySelectorAll('header a')).find(a => a.getAttribute('href') === '#achievements');
    if (achNav) achNav.click();
  })()`);
  await new Promise(r => setTimeout(r, 1200));

  const scrollPosAfterNavClick = await evalCode(`window.scrollY`);
  console.log('Scroll position after clicking Achievements nav:', scrollPosAfterNavClick);

  console.log('Console errors count:', consoleErrors.length);
  if (consoleErrors.length > 0) console.log('Console errors:', consoleErrors);
  console.log('Network 4xx/5xx errors count:', networkErrors.length);
  if (networkErrors.length > 0) console.log('Network errors:', networkErrors);

  ws.close();
  edge.kill();
  console.log('=== Clean State Verification Finished ===');
  process.exit(0);
}

main().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});

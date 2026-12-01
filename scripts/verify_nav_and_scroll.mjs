import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function main() {
  console.log('=== Starting Navigation, Scroll & Join Us Verification ===');
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9236',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);

  await new Promise(r => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9236/json')).json();
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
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
      if (status >= 400) networkErrors.push(`${status} ${d.params.response.url}`);
    }
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');

  const evalCode = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.value;
  const captureScreenshot = async (filename) => {
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(shot.data, 'base64');
    fs.writeFileSync(path.join(ARTIFACTS_DIR, filename), buffer);
    console.log(`Saved screenshot: ${filename} (${buffer.length} bytes)`);
  };
  const setViewport = async (width, height) => {
    await send('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor: 1, mobile: width < 768
    });
    await new Promise(r => setTimeout(r, 600));
  };

  const viewports = [
    { name: '1920px', w: 1920, h: 1080 },
    { name: '1366px', w: 1366, h: 768 },
    { name: '768px', w: 768, h: 1024 },
    { name: '390px', w: 390, h: 844 },
  ];

  for (const vp of viewports) {
    console.log(`\n--- Testing Viewport: ${vp.name} (${vp.w}x${vp.h}) ---`);
    await setViewport(vp.w, vp.h);
    await send('Page.navigate', { url: 'http://localhost:3000' });
    await new Promise(r => setTimeout(r, 2500));

    const navMetrics = await evalCode(`(() => {
      const header = document.querySelector('header');
      const icons = Array.from(document.querySelectorAll('nav a img')).map(img => {
        const r = img.getBoundingClientRect();
        return { alt: img.alt, width: Math.round(r.width), height: Math.round(r.height), top: Math.round(r.top) };
      });
      const logo = document.querySelector('header a[aria-label*="Homepage"] img')?.getBoundingClientRect();
      const join = document.querySelector('header a[href="/join"] img')?.getBoundingClientRect();
      const allSameRow = icons.every(i => Math.abs(i.top - icons[0].top) < 15);
      const overflow = document.documentElement.scrollWidth > window.innerWidth;
      return {
        headerHeight: Math.round(header.getBoundingClientRect().height),
        iconCount: icons.length,
        iconHeight: icons[0]?.height,
        allSameRow,
        logoHeight: logo ? Math.round(logo.height) : 0,
        joinHeight: join ? Math.round(join.height) : 0,
        overflow
      };
    })()`);
    console.log('Nav Metrics:', JSON.stringify(navMetrics));

    // Test every navigation destination
    const destinations = [
      { href: '/#welcome', targetId: 'welcome' },
      { href: '/#sofa', targetId: 'sofa' },
      { href: '/#break-time', targetId: 'break-time' },
      { href: '/#pink-hope', targetId: 'pink-hope' },
      { href: '/#start-here', targetId: 'hero' },
    ];

    for (const dest of destinations) {
      await evalCode(`document.querySelector('a[href="${dest.href}"]').click()`);
      await new Promise(r => setTimeout(r, 1100));
      const check = await evalCode(`(() => {
        const el = document.getElementById('${dest.targetId}');
        const r = el.getBoundingClientRect();
        const headerH = document.querySelector('header').getBoundingClientRect().height;
        return {
          scrollY: Math.round(window.scrollY),
          rectTop: Math.round(r.top),
          headerH: Math.round(headerH),
          inView: r.top < window.innerHeight && r.bottom > 0
        };
      })()`);
      console.log(`  Click ${dest.href} ->`, JSON.stringify(check));
      if (dest.targetId === 'sofa' && (vp.w === 1920 || vp.w === 390)) {
        await captureScreenshot(`proof_nav_sofa_${vp.w}.png`);
      }
    }

    if (vp.w === 1920 || vp.w === 390) {
      await captureScreenshot(`proof_nav_enlarged_${vp.w}.png`);
    }
  }

  // Test Join Us navigation from / -> /join
  console.log('\n--- Testing Join Us Button Navigation ---');
  await setViewport(1920, 1080);
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 2000));
  await evalCode(`document.querySelector('header a[href="/join"]').click()`);
  await new Promise(r => setTimeout(r, 2000));
  const joinCheck = await evalCode(`(() => {
    const form = document.getElementById('membership-form');
    const r = form ? form.getBoundingClientRect() : null;
    return {
      pathname: window.location.pathname,
      hasForm: !!form,
      formVisible: r ? (r.top < window.innerHeight && r.bottom > 0) : false
    };
  })()`);
  console.log('Join Us Navigation Result:', JSON.stringify(joinCheck));

  console.log('\nConsole errors:', consoleErrors.length);
  if (consoleErrors.length) console.log(consoleErrors);
  console.log('Network errors:', networkErrors.length);
  if (networkErrors.length) console.log(networkErrors);

  ws.close();
  try { edge.kill(); } catch {}
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}
  console.log('=== Verification Finished ===');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

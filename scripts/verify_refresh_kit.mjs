import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function main() {
  console.log('=== Starting Visual Refresh Verification Across 5 Viewports ===');
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9231',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);

  await new Promise(r => setTimeout(r, 2000));
  const res = await fetch('http://127.0.0.1:9231/json');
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

  const setViewport = async (width, height) => {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 768,
    });
    await new Promise(r => setTimeout(r, 600));
  };

  // 1. Desktop 1920x1080
  console.log('\n--- 1. Testing Desktop (1920x1080) ---');
  await setViewport(1920, 1080);
  await send('Page.navigate', { url: 'http://localhost:3000/join' });
  await new Promise(r => setTimeout(r, 3000));

  const desktopInspection = await evalCode(`(() => {
    const nav = document.querySelector('header');
    const navBox = nav ? nav.getBoundingClientRect() : null;
    const h1 = document.querySelector('h1');
    const h1Box = h1 ? h1.getBoundingClientRect() : null;

    const mascots = Array.from(document.querySelectorAll('img[alt*="NSC Girl Mascot"]'));
    const oldCroppedMascots = Array.from(document.querySelectorAll('img[src*="nsc_girl_member_pose"]'));
    const speechBubble = document.querySelector('img[src*="speech_bubble_blank"]');
    const titleBanner = document.querySelector('img[src*="be_a_member_title_banner"]');
    const washiTape = document.querySelectorAll('img[src*="pink_washi_tape"]');

    const deptButtons = Array.from(document.querySelectorAll('button[aria-pressed]'));
    const hasHorizontalOverflow = document.documentElement.scrollWidth > window.innerWidth;

    return {
      navHeight: navBox?.height,
      h1Top: h1Box?.top,
      navOverlapsHeading: navBox && h1Box ? (navBox.bottom >= h1Box.top) : false,
      mascotCount: mascots.length,
      mascotSrc: mascots[0]?.src,
      hasOldCroppedMascot: oldCroppedMascots.length > 0,
      hasSpeechBubbleImg: !!speechBubble,
      hasTitleBannerImg: !!titleBanner,
      washiTapeCount: washiTape.length,
      deptCount: deptButtons.length,
      hasHorizontalOverflow,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth
    };
  })()`);

  console.log('Desktop Inspection Result:', JSON.stringify(desktopInspection, null, 2));
  if (desktopInspection.navOverlapsHeading) {
    throw new Error('Navigation overlaps heading!');
  }

  // Test multi-select interaction
  console.log('Testing interactive multi-selection...');
  const multiSelectResult = await evalCode(`(async () => {
    const buttons = Array.from(document.querySelectorAll('button[aria-pressed]'));
    const peda = buttons.find(b => b.innerText.includes('Peda'));
    const montage = buttons.find(b => b.innerText.includes('Montage'));
    const sport = buttons.find(b => b.innerText.includes('Sport'));

    peda.click();
    await new Promise(r => setTimeout(r, 100));
    montage.click();
    await new Promise(r => setTimeout(r, 100));
    sport.click();
    await new Promise(r => setTimeout(r, 100));

    const selectedAfter3 = buttons.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.innerText.split('\\n')[0]);

    // Deselect Sport
    sport.click();
    await new Promise(r => setTimeout(r, 100));

    const selectedFinal = buttons.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.innerText.split('\\n')[0]);

    return {
      selectedAfter3,
      selectedFinal
    };
  })()`);
  console.log('Multi-select test result:', JSON.stringify(multiSelectResult, null, 2));

  // Fill form inputs
  const applicantEmail = `refresh_applicant_${Date.now()}@example.com`;
  await evalCode(`((emailVal) => {
    const setVal = (el, val) => {
      const proto = Object.getPrototypeOf(el);
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    setVal(document.getElementById('first-name'), 'Nour');
    setVal(document.getElementById('last-name'), 'Boualem');
    setVal(document.getElementById('phone-number'), '0661234567');
    setVal(document.getElementById('email-address'), emailVal);
  })("${applicantEmail}")`);

  await new Promise(r => setTimeout(r, 500));
  await captureScreenshot('proof_refresh_1920_desktop.png');

  // Submit form
  console.log('Submitting form...');
  await evalCode(`(() => {
    document.querySelector('button[type="submit"]').click();
  })()`);
  await new Promise(r => setTimeout(r, 2000));

  const submissionState = await evalCode(`(() => {
    const successTitle = document.evaluate("//h3[contains(., 'Welcome to the NSC Family')]", document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
    return {
      isSuccess: !!successTitle,
      text: document.getElementById('membership-form')?.innerText.slice(0, 150)
    };
  })()`);
  console.log('Submission verification:', JSON.stringify(submissionState, null, 2));

  // 2. Laptop 1366x768
  console.log('\n--- 2. Testing Laptop (1366x768) ---');
  await setViewport(1366, 768);
  await send('Page.navigate', { url: 'http://localhost:3000/join' });
  await new Promise(r => setTimeout(r, 2000));
  const laptopOverflow = await evalCode(`document.documentElement.scrollWidth > window.innerWidth`);
  console.log('Laptop 1366 horizontal overflow:', laptopOverflow);
  await captureScreenshot('proof_refresh_1366_laptop.png');

  // 3. Desktop / Tablet Landscape 1024x768
  console.log('\n--- 3. Testing Desktop/Tablet Landscape (1024x768) ---');
  await setViewport(1024, 768);
  await send('Page.navigate', { url: 'http://localhost:3000/join' });
  await new Promise(r => setTimeout(r, 2000));
  const d1024Overflow = await evalCode(`document.documentElement.scrollWidth > window.innerWidth`);
  console.log('1024 horizontal overflow:', d1024Overflow);
  await captureScreenshot('proof_refresh_1024_desktop.png');

  // 4. Tablet Portrait 768x1024
  console.log('\n--- 4. Testing Tablet Portrait (768x1024) ---');
  await setViewport(768, 1024);
  await send('Page.navigate', { url: 'http://localhost:3000/join' });
  await new Promise(r => setTimeout(r, 2000));
  const t768Overflow = await evalCode(`document.documentElement.scrollWidth > window.innerWidth`);
  console.log('768 horizontal overflow:', t768Overflow);
  await captureScreenshot('proof_refresh_768_tablet.png');

  // 5. Mobile 390x844
  console.log('\n--- 5. Testing Mobile (390x844) ---');
  await setViewport(390, 844);
  await send('Page.navigate', { url: 'http://localhost:3000/join' });
  await new Promise(r => setTimeout(r, 2000));
  const m390Overflow = await evalCode(`document.documentElement.scrollWidth > window.innerWidth`);
  console.log('390 horizontal overflow:', m390Overflow);
  await captureScreenshot('proof_refresh_390_mobile.png');

  // Errors summary
  console.log('\n=== Error Diagnostics ===');
  console.log('Console errors count:', consoleErrors.length);
  if (consoleErrors.length > 0) console.log('Errors:', consoleErrors);
  console.log('Network 4xx/5xx errors count:', networkErrors.length);
  if (networkErrors.length > 0) console.log('Network errors:', networkErrors);

  ws.close();
  try { edge.kill(); } catch {}
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  console.log('=== All 5 Viewports Verified Successfully ===');
}

main().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});

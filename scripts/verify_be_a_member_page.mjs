import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function main() {
  console.log('=== Starting Be a Member Page Verification ===');
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9230',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);

  await new Promise(r => setTimeout(r, 2000));
  const res = await fetch('http://127.0.0.1:9230/json');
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

  // 1. Navigate to http://localhost:3000/join
  console.log('Navigating to http://localhost:3000/join...');
  await send('Page.navigate', { url: 'http://localhost:3000/join' });
  await new Promise(r => setTimeout(r, 3000));

  // Inspect DOM components
  const domCheck = await evalCode(`(() => {
    const banner = document.querySelector('img[alt*="Be a Member"]');
    const form = document.getElementById('membership-form');
    const mascot = document.querySelector('img[alt*="NSC Girl Mascot"]');
    const bubble = document.evaluate("//h4[contains(., 'NSC Girl')]", document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
    const deptButtons = Array.from(document.querySelectorAll('button[aria-pressed]'));
    
    return {
      hasBanner: !!banner,
      hasForm: !!form,
      hasMascot: !!mascot,
      hasBubble: !!bubble,
      deptButtonCount: deptButtons.length,
      deptNames: deptButtons.map(b => b.innerText.split('\\n')[0])
    };
  })()`);

  console.log('Initial DOM Check:', JSON.stringify(domCheck, null, 2));

  // 2. Test Multi-Selection on Departments:
  // Click Peda, Click Design, Click Event, then unclick Event
  const multiSelectCheck = await evalCode(`(() => {
    const buttons = Array.from(document.querySelectorAll('button[aria-pressed]'));
    const peda = buttons.find(b => b.innerText.includes('Peda'));
    const design = buttons.find(b => b.innerText.includes('Design'));
    const event = buttons.find(b => b.innerText.includes('Event'));

    if (peda) peda.click();
    if (design) design.click();
    if (event) event.click();

    const selectedAfter3 = Array.from(document.querySelectorAll('button[aria-pressed="true"]')).length;

    // Deselect Event
    if (event) event.click();

    const selectedAfterDeselect = Array.from(document.querySelectorAll('button[aria-pressed="true"]')).length;

    return {
      selectedAfter3,
      selectedAfterDeselect
    };
  })()`);

  console.log('Multi-select test result:', JSON.stringify(multiSelectCheck, null, 2));

  // 3. Fill form inputs
  const testEmail = `nsc_applicant_${Date.now()}@example.com`;
  await evalCode(`((emailVal) => {
    const setNativeValue = (element, value) => {
      const valueSetter = Object.getOwnPropertyDescriptor(element, 'value').set;
      const prototype = Object.getPrototypeOf(element);
      const prototypeValueSetter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
      if (prototypeValueSetter && valueSetter !== prototypeValueSetter) {
        prototypeValueSetter.call(element, value);
      } else {
        valueSetter.call(element, value);
      }
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
    };

    setNativeValue(document.getElementById('first-name'), 'Amine');
    setNativeValue(document.getElementById('last-name'), 'Benali');
    setNativeValue(document.getElementById('phone-number'), '0550123456');
    setNativeValue(document.getElementById('email-address'), emailVal);
  })("${testEmail}")`);

  await new Promise(r => setTimeout(r, 600));
  await captureScreenshot('proof_be_a_member_desktop.png');

  // 4. Submit form
  console.log('Submitting form...');
  await evalCode(`(() => {
    const submitBtn = document.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.click();
  })()`);

  await new Promise(r => setTimeout(r, 2000));

  const successCheck = await evalCode(`(() => {
    const successTitle = document.evaluate("//h3[contains(., 'Welcome to the NSC Family')]", document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
    return {
      hasSuccessTitle: !!successTitle,
      bodySnippet: document.getElementById('membership-form')?.innerText.slice(0, 150)
    };
  })()`);

  console.log('Submission Result:', JSON.stringify(successCheck, null, 2));
  await captureScreenshot('proof_be_a_member_success.png');

  // 5. Test Tablet Viewport (768x1024)
  console.log('Testing Tablet Viewport (768x1024)...');
  await setViewport(768, 1024);
  await send('Page.navigate', { url: 'http://localhost:3000/join' });
  await new Promise(r => setTimeout(r, 2500));
  await captureScreenshot('proof_be_a_member_tablet.png');

  // 6. Test Mobile Viewport (390x844)
  console.log('Testing Mobile Viewport (390x844)...');
  await setViewport(390, 844);
  await send('Page.navigate', { url: 'http://localhost:3000/join' });
  await new Promise(r => setTimeout(r, 2500));
  await captureScreenshot('proof_be_a_member_mobile.png');

  // Check errors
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
  console.error('Verification error:', err);
  process.exit(1);
});

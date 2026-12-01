import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function runNavVerification() {
  console.log('=== Starting Top Navigation Verification (Enlarged Icons + Shift Right + Sofa Replacement) ===');
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch { }

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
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

  const consoleErrors = [];
  ws.addEventListener('message', (event) => {
    const d = JSON.parse(event.data);
    if (d.method === 'Log.entryAdded' && d.params?.entry?.level === 'error') {
      consoleErrors.push(d.params.entry.text);
    }
  });

  await send('Page.enable');
  await send('DOM.enable');
  await send('Runtime.enable');
  await send('Log.enable');

  const evalCode = async (expr) => {
    const res = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return res.result?.value;
  };

  const captureScreenshot = async (filename, clip = null) => {
    const params = { format: 'png' };
    if (clip) params.clip = clip;
    const { data } = await send('Page.captureScreenshot', params);
    const buf = Buffer.from(data, 'base64');
    fs.writeFileSync(filename, buf);
    const artPath = path.join(ARTIFACTS_DIR, path.basename(filename));
    fs.writeFileSync(artPath, buf);
    console.log(`Saved screenshot: ${filename} & ${artPath}`);
  };

  // 1. Navigate to localhost:3000
  console.log('Navigating to http://localhost:3000...');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 3500));

  // 2. Comprehensive check of elements, size, shift, and sofa icon
  const checkData = await evalCode(`
    (() => {
      const header = document.querySelector('header');
      const hStyle = window.getComputedStyle(header);
      const hRect = header.getBoundingClientRect();
      
      const logoLink = header.querySelector('a[href*="start-here"]');
      const logoRect = logoLink ? logoLink.getBoundingClientRect() : null;

      const navLinks = Array.from(header.querySelectorAll('nav[aria-label*="Section Navigation"] a'));
      const navItems = navLinks.map(a => {
        const r = a.getBoundingClientRect();
        const img = a.querySelector('img');
        return {
          href: a.getAttribute('href'),
          imgSrc: img ? img.getAttribute('src') : null,
          imgComplete: img ? img.complete && img.naturalWidth > 0 : false,
          imgWidth: img ? img.naturalWidth : 0,
          imgHeight: img ? img.naturalHeight : 0,
          renderedWidth: r.width,
          renderedHeight: r.height,
          x: r.x,
          y: r.y,
          centerY: r.y + r.height / 2
        };
      });

      const joinLink = header.querySelector('a[href="#welcome"]');
      const joinRect = joinLink ? joinLink.getBoundingClientRect() : null;

      // Group bounding box
      const firstNav = navItems[0];
      const lastNav = navItems[navItems.length - 1];
      const navGroupLeft = firstNav ? firstNav.x : 0;
      const navGroupRight = lastNav ? lastNav.x + lastNav.renderedWidth : 0;
      const navGroupCenter = (navGroupLeft + navGroupRight) / 2;
      const viewportCenter = window.innerWidth / 2;

      // Distance from Pink Hope to Join Us
      const joinUsLeft = joinRect ? joinRect.x : 9999;
      const clearanceToJoinUs = joinUsLeft - navGroupRight;

      // Vertical alignment check
      const allCenterYs = [
        logoRect ? logoRect.y + logoRect.height / 2 : 0,
        ...navItems.map(n => n.centerY),
        joinRect ? joinRect.y + joinRect.height / 2 : 0
      ];
      const avgCenterY = allCenterYs.reduce((a, b) => a + b, 0) / allCenterYs.length;
      const maxCenterDiff = Math.max(...allCenterYs.map(cy => Math.abs(cy - avgCenterY)));

      return {
        isTransparent: hStyle.backgroundColor === 'rgba(0, 0, 0, 0)' || hStyle.backgroundColor === 'transparent',
        navCount: navItems.length,
        navItems,
        sofaIconSrc: navItems.find(n => n.href === '#sofa')?.imgSrc,
        averageRenderedHeight: navItems.reduce((a, b) => a + b.renderedHeight, 0) / navItems.length,
        viewportCenter,
        navGroupCenter,
        isShiftedRight: navGroupCenter > viewportCenter,
        shiftOffsetPx: navGroupCenter - viewportCenter,
        clearanceToJoinUs,
        isJoinUsOverlapped: clearanceToJoinUs <= 0,
        maxCenterDiff,
        isSingleRowAligned: maxCenterDiff < 15,
        headerRect: { x: hRect.x, y: hRect.y, width: hRect.width, height: hRect.height }
      };
    })()
  `);
  console.log('Verification Results:', JSON.stringify(checkData, null, 2));

  // Capture desktop screenshots
  await captureScreenshot('proof_top_nav_desktop_initial.png');
  await captureScreenshot('proof_top_nav_header_zoom.png', { x: 0, y: 0, width: 1920, height: 140, scale: 1 });

  // 3. Test Hover on "The Sofa"
  const sofaItem = checkData.navItems.find(n => n.href === '#sofa');
  if (sofaItem && sofaItem.renderedWidth > 0) {
    console.log('Dispatching mouse move to Orange Sofa sticker...');
    await send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: Math.round(sofaItem.x + sofaItem.renderedWidth / 2),
      y: Math.round(sofaItem.y + sofaItem.renderedHeight / 2),
    });
    await new Promise(r => setTimeout(r, 600));
    await captureScreenshot('proof_top_nav_hover_sofa.png', { x: 300, y: 0, width: 1320, height: 140, scale: 1 });
  }

  // 4. Test Click & Scroll to "The Sofa"
  console.log('Clicking The Sofa (#sofa)...');
  await evalCode(`document.querySelector('a[href="#sofa"]').click();`);
  await new Promise(r => setTimeout(r, 2000));
  const activeSofa = await evalCode(`document.querySelector('nav[aria-label*="Section Navigation"] a[aria-current="page"]')?.getAttribute('href')`);
  console.log('Active section after clicking Sofa:', activeSofa);

  // 5. Test Click & Scroll to "The Break Time"
  console.log('Clicking The Break Time (#break-time)...');
  await evalCode(`document.querySelector('a[href="#break-time"]').click();`);
  await new Promise(r => setTimeout(r, 2000));
  const activeBreakTime = await evalCode(`document.querySelector('nav[aria-label*="Section Navigation"] a[aria-current="page"]')?.getAttribute('href')`);
  console.log('Active section after clicking Break Time:', activeBreakTime);
  await captureScreenshot('proof_nav_scroll_breaktime.png');

  // 6. Test Click & Scroll to "Pink Hope"
  console.log('Clicking Pink Hope (#pink-hope)...');
  await evalCode(`document.querySelector('a[href="#pink-hope"]').click();`);
  await new Promise(r => setTimeout(r, 2000));
  const activePinkHope = await evalCode(`document.querySelector('nav[aria-label*="Section Navigation"] a[aria-current="page"]')?.getAttribute('href')`);
  console.log('Active section after clicking Pink Hope:', activePinkHope);
  await captureScreenshot('proof_nav_scroll_pinkhope.png');

  // 7. Scroll back to top
  await evalCode(`document.querySelector('a[href="#start-here"]').click();`);
  await new Promise(r => setTimeout(r, 2000));

  // 8. Mobile Viewports Testing (390x844, 360x800, 414x896)
  const mobileViewports = [
    { width: 390, height: 844, name: '390x844' },
    { width: 360, height: 800, name: '360x800' },
    { width: 414, height: 896, name: '414x896' },
  ];

  for (const vp of mobileViewports) {
    console.log(`Testing Mobile Viewport ${vp.name}...`);
    await send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await evalCode(`window.scrollTo(0, 0);`);
    await new Promise(r => setTimeout(r, 1200));

    const check = await evalCode(`
      (() => {
        const scrollWidth = document.documentElement.scrollWidth;
        const innerWidth = window.innerWidth;
        const header = document.querySelector('header');
        const hRect = header ? header.getBoundingClientRect() : null;
        
        const logo = header.querySelector('a[href*="start-here"]');
        const join = header.querySelector('a[href="#welcome"]');
        const lRect = logo ? logo.getBoundingClientRect() : null;
        const jRect = join ? join.getBoundingClientRect() : null;
        
        return {
          scrollWidth,
          innerWidth,
          hasHorizontalOverflow: scrollWidth > innerWidth,
          isSingleRow: Math.abs((lRect?.y || 0) - (jRect?.y || 0)) < 15,
          headerHeight: hRect ? hRect.height : 0
        };
      })()
    `);
    console.log(`Mobile ${vp.name} metrics:`, check);
    await captureScreenshot(`proof_top_nav_mobile_${vp.name.split('x')[0]}.png`);
    if (vp.name === '390x844') {
      await captureScreenshot('proof_top_nav_mobile_390_header.png', { x: 0, y: 0, width: 390, height: 100, scale: 2 });
    }
  }

  // 9. Test Mobile Click on Welcome
  console.log('Testing mobile tap on Welcome (#welcome)...');
  await evalCode(`document.querySelector('a[href="#welcome"]').click();`);
  await new Promise(r => setTimeout(r, 2000));
  await captureScreenshot('proof_top_nav_mobile_welcomescroll.png');

  console.log('=== Console Errors Encountered ===');
  console.log(consoleErrors.length === 0 ? 'None (Clean!)' : consoleErrors);

  ws.close();
  try { edge.kill(); } catch { }
  console.log('=== Top Navigation Verification Completed! ===');
}

runNavVerification().catch(console.error);

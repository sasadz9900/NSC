import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:/Users/MED HIGH TECH/.gemini/antigravity/brain/4105395a-08be-42ad-82c8-4bf5f2efb0cd';

async function main() {
  console.log('=== Starting Full Quality Assurance Verification ===');
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    '--remote-debugging-port=9237',
    '--remote-allow-origins=*',
    '--window-size=1920,1080',
    'about:blank',
  ]);

  await new Promise((r) => setTimeout(r, 2000));
  const tabs = await (await fetch('http://127.0.0.1:9237/json')).json();
  const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));

  let id = 1;
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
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

  const evalCode = async (expr) =>
    (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }))
      .result?.value;

  const capture = async (filename) => {
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(shot.data, 'base64');
    fs.writeFileSync(path.join(ARTIFACTS_DIR, filename), buffer);
    console.log(`Saved ${filename} (${buffer.length} bytes)`);
  };

  const setViewport = async (width, height) => {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 768,
    });
    await new Promise((r) => setTimeout(r, 500));
  };

  // ================================================================
  // 1. MULTI-VIEWPORT NAVIGATION & SCROLL VERIFICATION
  // ================================================================
  const viewports = [
    { name: '1920x1080', w: 1920, h: 1080 },
    { name: '1366x768', w: 1366, h: 768 },
    { name: '1024x768', w: 1024, h: 768 },
    { name: '768x1024', w: 768, h: 1024 },
    { name: '390x844', w: 390, h: 844 },
  ];

  for (const vp of viewports) {
    console.log(`\n--- Testing Homepage Navigation @ ${vp.name} ---`);
    await setViewport(vp.w, vp.h);
    await send('Page.navigate', { url: 'http://localhost:3000' });
    await new Promise((r) => setTimeout(r, 2500));

    const headerCheck = await evalCode(`(() => {
      const header = document.querySelector('header');
      const imgs = Array.from(document.querySelectorAll('nav a img'));
      const logo = document.querySelector('header a[aria-label*="Homepage"]')?.getBoundingClientRect();
      const join = document.querySelector('header a[href="/join"]')?.getBoundingClientRect();
      const rects = imgs.map(i => i.getBoundingClientRect());
      const firstTop = rects[0]?.top || 0;
      const allSameRow = rects.every(r => Math.abs(r.top - firstTop) < 15);
      const anyNavOverlapLogo = logo && rects.some(r => r.left < logo.right - 2);
      const anyNavOverlapJoin = join && rects.some(r => r.right > join.left + 2);
      const imgsLoaded = imgs.every(i => i.complete && i.naturalWidth > 0);
      return {
        navCount: imgs.length,
        iconHeights: rects.map(r => Math.round(r.height)),
        allSameRow,
        anyNavOverlapLogo,
        anyNavOverlapJoin,
        imgsLoaded,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    })()`);
    console.log(`Header Check (${vp.name}):`, JSON.stringify(headerCheck));

    if (headerCheck.navCount !== 6) {
      throw new Error(`Expected 6 nav icons on ${vp.name}, got ${headerCheck.navCount}`);
    }
    if (!headerCheck.allSameRow || headerCheck.overflow) {
      throw new Error(`Layout issue on ${vp.name}: ${JSON.stringify(headerCheck)}`);
    }

    if (vp.w === 1920) await capture('qa_1920_hero_nav.png');
    if (vp.w === 390) await capture('qa_390_mobile_hero.png');

    // Click all 6 nav items in sequence and verify alignment
    const destinations = [
      { href: '/#welcome', id: 'welcome' },
      { href: '/#sofa', id: 'sofa' },
      { href: '/#break-time', id: 'break-time' },
      { href: '/#pink-hope', id: 'pink-hope' },
      { href: '/#achievements', id: 'our-achievements' },
      { href: '/#start-here', id: 'hero' },
    ];

    for (const d of destinations) {
      await evalCode(`document.querySelector('nav a[href="${d.href}"]').click()`);
      await new Promise((r) => setTimeout(r, 1100));
      const pos = await evalCode(`(() => {
        const el = document.getElementById('${d.id}');
        const r = el.getBoundingClientRect();
        return { top: Math.round(r.top), bottom: Math.round(r.bottom), scrollY: Math.round(window.scrollY) };
      })()`);
      console.log(`  Clicked ${d.href} -> rectTop: ${pos.top}, scrollY: ${pos.scrollY}`);

      if (vp.w === 1920 && d.id === 'sofa') await capture('qa_1920_sofa.png');
      if (vp.w === 1920 && d.id === 'break-time') await capture('qa_1920_breaktime.png');
      if (vp.w === 1920 && d.id === 'our-achievements') await capture('qa_1920_achievements.png');
    }
  }

  // ================================================================
  // 2. THE SOFA ANIMATION CONTINUITY & PILLOW BOUNDARY TESTING
  // ================================================================
  console.log('\n--- Testing The Sofa Mascot Continuity & Pillow Boundaries @ 1920x1080 ---');
  await setViewport(1920, 1080);
  await evalCode(`document.querySelector('nav a[href="/#sofa"]').click()`);
  await new Promise((r) => setTimeout(r, 1100));

  const sofaTest = await evalCode(`(async () => {
    const sofa = document.getElementById('sofa');
    const stage = sofa.querySelector('div.aspect-\\\\[1706\\\\/922\\\\]');
    const stageRect = stage.getBoundingClientRect();
    const p2 = sofa.querySelector('[aria-label*="Blue-flower cushion"]');
    const p2Start = p2.getBoundingClientRect();

    // Drag Pillow 2 toward "The Sofa" banner (right +550, up -320)
    const cx = p2Start.left + p2Start.width / 2;
    const cy = p2Start.top + p2Start.height / 2;
    p2.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 99, clientX: cx, clientY: cy, bubbles: true }));
    p2.dispatchEvent(new PointerEvent('pointermove', { pointerId: 99, clientX: cx + 550, clientY: cy - 320, bubbles: true }));
    await new Promise(r => setTimeout(r, 100));
    const p2ClampedDrag = p2.getBoundingClientRect();
    p2.dispatchEvent(new PointerEvent('pointerup', { pointerId: 99, clientX: cx + 550, clientY: cy - 320, bubbles: true }));
    await new Promise(r => setTimeout(r, 500));

    // Check mascot opacity continuously visible during upset state
    const mascotImgs = Array.from(sofa.querySelectorAll('div.hidden.md\\\\:block img[src*="/character/"]'));
    const activeVisibleDuringUpset = mascotImgs.filter(img => getComputedStyle(img).opacity === '1' && img.complete && img.naturalWidth > 0).length;
    const upsetNoteVisible = sofa.innerText.includes("Don't mess up our place!");

    // Snap Pillow 2 back home via Escape key
    p2.focus();
    p2.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await new Promise(r => setTimeout(r, 900));

    const activeVisibleDuringThankYou = mascotImgs.filter(img => getComputedStyle(img).opacity === '1' && img.complete && img.naturalWidth > 0).length;
    const thankYouVisible = sofa.innerText.includes("Thank you!");

    return {
      stageLeft: Math.round(stageRect.left),
      stageWidth: Math.round(stageRect.width),
      clampedRightRatio: Number(((p2ClampedDrag.right - stageRect.left) / stageRect.width).toFixed(3)),
      clampedTopRatio: Number(((p2ClampedDrag.top - stageRect.top) / stageRect.height).toFixed(3)),
      activeVisibleDuringUpset,
      upsetNoteVisible,
      activeVisibleDuringThankYou,
      thankYouVisible
    };
  })()`);
  console.log('Sofa Test:', JSON.stringify(sofaTest, null, 2));
  if (sofaTest.clampedRightRatio > 0.67 || sofaTest.activeVisibleDuringUpset !== 1 || sofaTest.activeVisibleDuringThankYou !== 1) {
    throw new Error('Sofa boundary or mascot continuity check failed!');
  }

  // ================================================================
  // 3. BREAK TIME MICROWAVE TOOLTIP & FOOTER CHECK
  // ================================================================
  console.log('\n--- Testing Break Time Tooltip & Footer Contacts @ 1920x1080 ---');
  await evalCode(`document.querySelector('nav a[href="/#break-time"]').click()`);
  await new Promise((r) => setTimeout(r, 1100));
  const breakTimeCheck = await evalCode(`(async () => {
    const bt = document.getElementById('break-time');
    const mwBtn = bt.querySelector('button[aria-label*="Brandt microwave"]');
    mwBtn.click();
    await new Promise(r => setTimeout(r, 200));
    const bubble = bt.querySelector('[role="alert"]');
    const br = bubble ? bubble.getBoundingClientRect() : null;
    const sr = bt.querySelector('div.aspect-\\\\[1670\\\\/941\\\\]').getBoundingClientRect();
    return {
      hasBubble: !!bubble,
      bubbleRightRatio: br ? Number(((br.right - sr.left) / sr.width).toFixed(3)) : null
    };
  })()`);
  console.log('Break Time Tooltip Check:', JSON.stringify(breakTimeCheck));

  // Scroll to footer and capture screenshot + inspect footer links
  await evalCode(`window.scrollTo(0, document.documentElement.scrollHeight)`);
  await new Promise((r) => setTimeout(r, 800));
  await capture('qa_1920_footer.png');

  const footerCheck = await evalCode(`(() => {
    const f = document.querySelector('footer');
    const fb = f.querySelector('a[href="https://www.facebook.com/naturalsciencesclub"]');
    const ig = f.querySelector('a[href="https://www.instagram.com/natural_sciences_club/"]');
    const tt = f.querySelector('a[href="https://www.tiktok.com/@natural_sicences_club"]');
    const mail = f.querySelector('a[href="mailto:blidansclub@gmail.com"]');
    const map = f.querySelector('a[href*="bing.com/maps"]');
    const exploreLinks = Array.from(f.querySelectorAll('ul a')).map(a => a.innerText.trim());
    return {
      fbOk: fb?.target === '_blank' && fb?.rel?.includes('noopener'),
      igOk: ig?.target === '_blank' && ig?.rel?.includes('noopener'),
      ttOk: tt?.target === '_blank' && tt?.rel?.includes('noopener'),
      mailOk: !!mail,
      mapOk: map?.target === '_blank' && f.innerText.includes('Amphi 3 de la faculté des sciences de la nature et de la vie, Université Saad Dahlab, Blida, Algeria, 09000.'),
      exploreLinks
    };
  })()`);
  console.log('Footer Contacts Check:', JSON.stringify(footerCheck, null, 2));

  // ================================================================
  // 4. JOIN US ROUTE TRANSITION & BE A MEMBER QA (1920px & 390px)
  // ================================================================
  console.log('\n--- Testing Join Us Transition & Be a Member Layout ---');
  await setViewport(1920, 1080);
  await evalCode(`window.scrollTo(0, 0)`);
  await new Promise((r) => setTimeout(r, 300));
  await evalCode(`document.querySelector('header a[href="/join"]').click()`);
  await new Promise((r) => setTimeout(r, 2000));

  const joinCheck = await evalCode(`(() => {
    const hasSpatialText = document.body.innerText.toUpperCase().includes('INITIALIZING SPATIAL');
    const mascots = document.querySelectorAll('img[alt*="NSC Girl Mascot"]');
    const bubbles = document.querySelectorAll('img[src*="speech_bubble_blank"]');
    const banner = document.querySelector('h1');
    const bannerBox = banner ? banner.getBoundingClientRect() : null;
    const navBox = document.querySelector('header').getBoundingClientRect();
    const mascotBox = mascots[0]?.getBoundingClientRect();
    const form = document.getElementById('membership-form');
    return {
      pathname: window.location.pathname,
      hasSpatialText,
      mascotCount: mascots.length,
      bubbleCount: bubbles.length,
      mascotFullyVisibleY: mascotBox ? (mascotBox.top > navBox.bottom && mascotBox.bottom <= window.innerHeight + 60) : false,
      navOverlapsHeading: bannerBox ? bannerBox.top <= navBox.bottom : false,
      hasForm: !!form,
      overflow: document.documentElement.scrollWidth > window.innerWidth
    };
  })()`);
  console.log('Be a Member Check (1920px):', JSON.stringify(joinCheck, null, 2));
  await capture('qa_1920_join.png');

  // Test interactive multi-select departments & membership form submission (restores JSON file afterwards)
  const subFile = path.join(process.cwd(), 'data', 'membership_submissions.json');
  const prevSubsRaw = fs.existsSync(subFile) ? fs.readFileSync(subFile, 'utf-8') : null;
  const uniqueEmail = `qa_verify_${Date.now()}@example.com`;
  const submitCheck = await evalCode(`(async () => {
    const form = document.getElementById('membership-form');
    const setNativeVal = (el, val) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const inputs = Array.from(form.querySelectorAll('input'));
    setNativeVal(inputs[0], 'Yasmine');
    setNativeVal(inputs[1], 'Khelifi');
    setNativeVal(inputs[2], '0551234567');
    setNativeVal(inputs[3], '${uniqueEmail}');

    const btns = Array.from(form.querySelectorAll('button[type="button"]'));
    const pedaBtn = btns.find(b => b.innerText.includes('Peda'));
    const designBtn = btns.find(b => b.innerText.includes('Design'));
    const sportBtn = btns.find(b => b.innerText.includes('Sport'));
    pedaBtn?.click();
    designBtn?.click();
    sportBtn?.click();
    sportBtn?.click(); // toggle off Sport, leaving Peda + Design

    await new Promise(r => setTimeout(r, 150));
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.click();
    await new Promise(r => setTimeout(r, 1500));
    return {
      successVisible: form.innerText.includes('NSC-') || form.innerText.includes('Welcome to NSC') || form.innerText.includes('Application'),
      textPreview: form.innerText.slice(0, 260)
    };
  })()`);
  const afterSubsRaw = fs.existsSync(subFile) ? fs.readFileSync(subFile, 'utf-8') : '[]';
  const savedEntry = JSON.parse(afterSubsRaw).find((s) => s.email === uniqueEmail);
  if (prevSubsRaw !== null) fs.writeFileSync(subFile, prevSubsRaw, 'utf-8');
  console.log('Membership Multi-Select Submit Check:', JSON.stringify({
    successVisible: submitCheck.successVisible,
    savedDepartments: savedEntry?.departments,
    savedFormatted: savedEntry?.departmentsFormatted,
  }, null, 2));
  if (!savedEntry || savedEntry.departments?.length !== 2) {
    throw new Error('Membership multi-select form submission failed verification!');
  }
  await evalCode(`window.location.reload()`);
  await new Promise((r) => setTimeout(r, 1500));

  // Test mobile 390px on Be a Member & Footer
  await setViewport(390, 844);
  await new Promise((r) => setTimeout(r, 800));
  const joinMobileCheck = await evalCode(`(() => ({
    overflow: document.documentElement.scrollWidth > window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth
  }))()`);
  console.log('Be a Member Mobile Check (390px):', JSON.stringify(joinMobileCheck));
  await capture('qa_390_mobile_join.png');

  await evalCode(`window.scrollTo(0, document.documentElement.scrollHeight)`);
  await new Promise((r) => setTimeout(r, 600));
  await capture('qa_390_mobile_footer.png');

  // Verify console & network errors
  console.log('\n=== Error Summary ===');
  console.log('Console errors:', consoleErrors.length, consoleErrors);
  console.log('Network errors:', networkErrors.length, networkErrors);

  ws.close();
  try { edge.kill(); } catch {}
  try { execSync('taskkill /f /im msedge.exe', { stdio: 'ignore' }); } catch {}

  if (consoleErrors.length > 0 || networkErrors.length > 0) {
    throw new Error('Console or Network errors occurred during verification!');
  }
  console.log('=== Full QA Verification PASSED ===');
}

main().catch((err) => {
  console.error('QA Failed:', err);
  process.exit(1);
});

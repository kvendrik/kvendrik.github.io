// Regression check for Portal Rooms (game) and the Portal Workshop. Run before every publish:
//   node tools/regress.js            (both)     node tools/regress.js game|workshop
// Serves the game and workshop builds (PORT below: <root>/port or <root>) as https://local.test, maps the three CDN to the local install,
// drives the real pages in headless Chromium (WebGL 2 fallback) and prints PASS/FAIL per check.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
// The working copy's root: PORTALS_ROOT, else the folder above this script. The builds are in <root>/port/out and
// port/ws there, or in <root>/out and <root>/ws in a checkout of the repository's portals/ folder.
const S = process.env.PORTALS_ROOT || path.resolve(__dirname, '..');
const PORT = fs.existsSync(path.join(S, 'port', 'src')) ? path.join(S, 'port') : S;
const THREE_ROOT = S + '/npm/node_modules/three';
const PORT_THREE = PORT + '/node_modules/three';
const NOISE = /GL Driver|Feedback loop|THREE\.Clock|WebGPU is not available|GPU stall/;
const results = [];
// Every file a page asked for, by root: written out at the end, so a publish can be checked to carry all of them
// (a file that exists here but was never uploaded is the classic way a published page hangs while loading).
const requested = new Set();
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

async function open(browser, root) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 680 } });
  const errors = [], missing = [];
  page.on('console', m => { if ((m.type() === 'error') && !NOISE.test(m.text())) errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message.slice(0, 200)));
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.hostname === 'cdn.jsdelivr.net') {
      const rel = u.pathname.replace(/^\/npm\/three@[^/]+\//, '');
      const f = [PORT_THREE, THREE_ROOT].map(r => path.join(r, rel)).find(fs.existsSync);
      return f ? route.fulfill({ body: fs.readFileSync(f), contentType: 'application/javascript' }) : route.fulfill({ status: 404 });
    }
    if (u.hostname === 'local.test') {
      const f = path.join(root, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname));
      if (!fs.existsSync(f)) { missing.push(u.pathname); return route.fulfill({ status: 404, body: 'nf' }); }
      requested.add(path.relative(root, f));
      let body = fs.readFileSync(f);
      if (f.endsWith('index.html')) body = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + body + '</body></html>';
      const ext = path.extname(f);
      // Like the artifact host: no fetching data: or blob: URLs (the published pages failed exactly there).
      const headers = f.endsWith('index.html') ? { 'Content-Security-Policy': "connect-src 'self' https://cdn.jsdelivr.net" } : {};
      const ct = { '.js': 'application/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.txt': 'text/plain', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2' }[ext] || 'application/octet-stream';
      return route.fulfill({ body, contentType: ct, headers });
    }
    return route.abort();
  });
  return { page, errors, missing };
}

async function game(browser) {
  console.log('\n== Game');
  const { page, errors, missing } = await open(browser, PORT + '/out');
  const t0 = Date.now();
  await page.goto('https://local.test/#hall');
  const ready = await page.waitForFunction(() => window.__portalReady, null, { timeout: 180000 }).then(() => true, () => false);
  check('G1 loads and warms up (the hall, #hall)', ready, `${((Date.now() - t0) / 1000).toFixed(1)} s, renderer ${await page.evaluate(() => window.__portalRenderer)}`);
  if (!ready) return page.close();
  // click to play: the hall has no opening, play starts at once
  await page.waitForFunction(() => document.getElementById('load').classList.contains('ready'), null, { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => document.getElementById('load').click());
  check('G1b click to play starts play at once (no opening in the hall)', await page.evaluate(() => window.__intro.phase === 'done' && !window.__intro.cinematic));
  await page.waitForTimeout(1500);
  const st = () => page.evaluate(() => { const s = window.__portalState; return { phase: null, p: s.portals.slice(0, 2).map(p => p.state), feet: s.state.feet.toArray() }; });
  const lure = await page.evaluate(() => { const p = window.__portalState.portals[0]; return { state: p.state, pos: p.pos.toArray() }; });
  check('G2 the lure lies on the floor at the far end', lure.state === 'locked' && Math.abs(lure.pos[1]) < 0.1 && lure.pos[2] < -1, JSON.stringify(lure.pos.map(v => +v.toFixed(2))));
  const hands = await page.evaluate(() => window.__handsDebug);
  check('G3 hands built, every mesh within WebGPU\'s 8 vertex buffers', Array.isArray(hands) && hands.length > 0 && hands.every(h => h.buffers <= 8), JSON.stringify(hands && hands.map(h => h.buffers)));
  await page.keyboard.press('KeyQ'); await page.waitForTimeout(400);
  check('G4 no portals before the power', !(await st()).p.includes('carried'));
  // walk up to the lure
  await page.evaluate(() => window.__portalState.state.feet.set(0, 0, 2.2));
  await page.keyboard.down('KeyW');
  let vanished = false;
  for (let i = 0; i < 40 && !vanished; i++) { await page.waitForTimeout(250); vanished = (await st()).p[0] !== 'locked'; }
  await page.keyboard.up('KeyW');
  const d = await page.evaluate(() => Math.hypot(window.__portalState.state.feet.x, window.__portalState.state.feet.z + 2.6));
  check('G5 the lure vanishes as you near it (about 3.5 m)', vanished && d > 2.4 && d < 3.8, `at ${d.toFixed(2)} m`);
  // the game has no dev panel (the tuning sidebar is the workshop's): #dev shows nothing
  await page.evaluate(() => { location.hash = 'hall-dev'; }); await page.waitForTimeout(500);
  check('G5b no dev panel or tuning sidebar in the game, even with #dev', await page.evaluate(() => !document.querySelector('.dev, .tw, #tuner')));
  // skip the rest of the intro (the mouse isn't captured yet)
  await page.evaluate(() => { window.__skipIntro(); window.__storyCtl.skip(); });
  await page.evaluate(() => { location.hash = 'hall'; });
  await page.waitForFunction(() => window.__story && window.__story.phase === 'free', null, { timeout: 60000 }).catch(() => {});
  await page.waitForFunction(() => document.getElementById('hint').classList.contains('on'), null, { timeout: 30000 }).catch(() => {});
  const hintNow = () => page.evaluate(() => { const h = document.getElementById('hint'); return h.classList.contains('on') ? h.textContent.replace(/\s+/g, ' ').trim() : ''; });
  // QA: a Q tap made in the page, keydown and keyup in one task. With a portal out, Q is a tap or a hold (held 0.38 s takes
  // them back), and Playwright's keyboard.press sends the keyup only once the page has handled the keydown: under load
  // that is seconds later, so the game rightly saw a hold (G10b-G13 failed; qa/PASS-2.md 16).
  const tapQ = () => page.evaluate(() => { const k = (type) => new KeyboardEvent(type, { code: 'KeyQ', key: 'q', bubbles: true, cancelable: true }); document.body.dispatchEvent(k('keydown')); document.body.dispatchEvent(k('keyup')); });
  check('G6 hint "Press Q" after the power', /^Press Q$/.test(await hintNow()), JSON.stringify(await hintNow()));
  await page.keyboard.press('KeyQ');
  await page.waitForFunction(() => window.__portalState.portals[0].state === 'carried', null, { timeout: 30000 }).catch(() => {});
  let s = await st();
  check('G7 Q calls up the orange portal', s.p[0] === 'carried', s.p.join(','));
  await page.waitForFunction(() => /Click a wall/.test(document.getElementById('hint').textContent), null, { timeout: 30000 }).catch(() => {});
  check('G7b hint "Click a wall to place it"', /Click a wall/.test(await hintNow()), JSON.stringify(await hintNow()));
  console.log('QPROBE-LOCK', 'before G8', JSON.stringify(await page.evaluate(() => ({ lock: !!document.pointerLockElement, p: window.__portalState.portals.slice(0, 2).map((q) => q.state), t: Math.round(performance.now()) }))));
  // QA: click only if the cursor isn't captured yet. The click to play (G1b) usually captured it already, and a click
  // while captured is a throw (or, with nothing in hand, calls up the next portal): if the hands were free, G8's click
  // threw the orange from wherever he looked, and G9's click then called up the twin (G10 failed, "Click a wall").
  if (!(await page.evaluate(() => !!document.pointerLockElement))) { await page.mouse.click(550, 340); await page.waitForTimeout(400); }
  console.log('QPROBE-LOCK', 'after G8', JSON.stringify(await page.evaluate(() => ({ lock: !!document.pointerLockElement, p: window.__portalState.portals.slice(0, 2).map((q) => q.state), t: Math.round(performance.now()) }))));
  check('G8 a click captures the mouse', await page.evaluate(() => !!document.pointerLockElement));
  // throw from a known spot, level, at the end wall (-z)
  // aimed a little low, so the portal's lower edge comes near the floor and G12 can walk into it (thrown level it hangs
  // at eye height, a metre off the floor, and only a jump goes in)
  await page.evaluate(() => { const s = window.__portalState.state; s.feet.set(0, 0, 3); s.vel.set(0, 0, 0); s.yaw = 0; s.pitch = -0.1; });
  await page.waitForTimeout(300);
  await page.mouse.click(550, 340);
  let landed = false;
  for (let i = 0; i < 100 && !landed; i++) { await page.waitForTimeout(300); landed = (await st()).p[0] === 'locked'; }
  check('G9 a click throws it and it lands', landed);
  console.log('QPROBE-LOCK', 'after G9', JSON.stringify(await page.evaluate(() => ({ lock: !!document.pointerLockElement, p: window.__portalState.portals.slice(0, 2).map((q) => q.state), t: Math.round(performance.now()) }))));
  await page.waitForFunction(() => /again/.test(document.getElementById('hint').textContent), null, { timeout: 30000 }).catch(() => {});
  check('G10 hint "Press Q again" after the first lands', /^Press Q again$/.test(await hintNow()), JSON.stringify(await hintNow()));
  // the twin, on a side wall
  await page.evaluate(() => { const s = window.__portalState.state; s.feet.set(0, 0, 3); s.vel.set(0, 0, 0); s.yaw = Math.PI / 2; s.pitch = 0; });
  await page.evaluate(() => { window.__qp = []; const T = () => performance.now();
    addEventListener('keydown', (e) => { if (e.code === 'KeyQ') window.__qp.push(['down', Math.round(T()), Math.round(e.timeStamp)]); }, true);
    addEventListener('keyup', (e) => { if (e.code === 'KeyQ') window.__qp.push(['up', Math.round(T()), Math.round(e.timeStamp)]); }, true);
    let last = '';
    const tick = () => { const p = window.__portalState; const v = JSON.stringify(p && p.portals ? p.portals.slice(0, 2).map((q) => q.state) : null); if (v !== last) { window.__qp.push(['p', Math.round(T()), v]); last = v; } requestAnimationFrame(tick); }; tick();
    let lf = T(); const fr = () => { const n = T(); if (n - lf > 300) window.__qp.push(['longframe', Math.round(lf), Math.round(n - lf)]); lf = n; requestAnimationFrame(fr); }; fr(); });
  await tapQ(); // QA: in-page tap (see tapQ)
  await page.waitForFunction(() => /Click a wall/.test(document.getElementById('hint').textContent), null, { timeout: 30000 }).catch(() => {});
  console.log('QPROBE', JSON.stringify(await page.evaluate(() => window.__qp)));
  check('G10b hint "Click a wall to place it" again', /Click a wall/.test(await hintNow()), JSON.stringify(await hintNow()));
  if (process.env.QSTOP) { await page.close(); return; }
  await page.mouse.click(550, 340);
  let both = false;
  for (let i = 0; i < 100 && !both; i++) { await page.waitForTimeout(300); both = (await st()).p.every(x => x === 'locked'); }
  check('G11 the blue twin lands too', both, (await st()).p.join(','));
  await page.waitForFunction(() => /Step through/.test(document.getElementById('hint').textContent), null, { timeout: 30000 }).catch(() => {});
  check('G11b hint "Step through"', /Step through/.test(await hintNow()), JSON.stringify(await hintNow()));
  // walk through the orange one (only meaningful with both down)
  if (!both) { check('G12 walking into one portal brings you out of the other', false, 'skipped: the pair is not down'); } else {
  const tp = await page.evaluate(async () => {
    const { state, portals } = window.__portalState, A = portals[0], B = portals[1];
    const out = A.normal.clone().setY(0).normalize();
    state.feet.copy(A.pos).addScaledVector(out, 0.9); state.feet.y = 0; state.vel.set(0, 0, 0);
    state.yaw = Math.atan2(out.x, out.z); state.pitch = 0;
    return { a: A.pos.toArray(), b: B.pos.toArray(), na: A.normal.toArray(), nb: B.normal.toArray(), sa: A.size, start: state.feet.toArray() };
  });
  await page.evaluate(() => { window.__through = false; window.addEventListener('portal:through', () => (window.__through = true), { once: true }); });
  await page.keyboard.down('KeyW');
  // the simulation runs slower than real time on a loaded machine: walk until we have gone through, or give up
  await page.waitForFunction(() => window.__through, null, { timeout: 150000, polling: 50 }).catch(() => {});
  await page.keyboard.up('KeyW');
  await page.waitForFunction(() => !document.getElementById('hint').classList.contains('on'), null, { timeout: 15000 }).catch(() => {});
  const after = await page.evaluate(() => window.__portalState.state.feet.toArray());
  check('G12b the hint clears after stepping through', (await hintNow()) === '', JSON.stringify(await hintNow()));
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[2] - q[2]);
  check('G12 walking into one portal brings you out of the other', dist(after, tp.b) < dist(after, tp.a), `near B ${dist(after, tp.b).toFixed(1)} m, A ${dist(after, tp.a).toFixed(1)} m; ` + JSON.stringify({ ...tp, after }, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v));
  }
  // after stepping through he looks at his hand (a moment Q cuts short); on a slow machine give the frame loop time
  await page.waitForTimeout(800);
  await tapQ(); // QA: in-page tap (see tapQ)
  await page.waitForFunction(() => window.__portalState.portals.slice(0, 2).every((p) => p.state === 'closing' || p.state === 'off'), null, { timeout: 30000 }).catch(() => {});
  if (!both) check('G13 Q with both out takes both back', false, 'skipped'); else check('G13 Q with both out takes both back', (await st()).p.every(x => x === 'closing' || x === 'off'), (await st()).p.join(','));
  check('G14 no files missing', missing.length === 0, missing.slice(0, 5).join(' '));
  check('G15 no errors in the console', errors.length === 0, errors.slice(0, 3).join(' | '));
  await page.close();
}

// The cistern, the first level and the default start: it loads, the two-coloured lure lies on the altar, and walking
// toward it makes it vanish and starts finding the power.
async function cistern(browser) {
  console.log('\n== Cistern (default start)');
  const { page, errors, missing } = await open(browser, PORT + '/out');
  await page.goto('https://local.test/');
  const ready = await page.waitForFunction(() => window.__portalReady, null, { timeout: 180000 }).then(() => true, () => false);
  check('C1 the game starts in the cistern', ready && (await page.evaluate(() => window.__portalState.state.feet.y > 0.6)));
  if (!ready) return page.close();
  // the opening: "Click to play", then letterboxed, the controls not yet his; then skipped for the rest
  await page.waitForFunction(() => document.getElementById('load').classList.contains('ready'), null, { timeout: 20000 }).catch(() => {});
  const playText = await page.evaluate(() => document.getElementById('play').textContent.trim());
  await page.evaluate(() => document.getElementById('load').click());
  await page.waitForTimeout(400);
  const yaw0 = await page.evaluate(() => window.__portalState.state.feet.toArray());
  await page.keyboard.down('KeyW'); await page.waitForTimeout(1500); await page.keyboard.up('KeyW');
  const op = await page.evaluate(() => ({ phase: window.__intro.phase, cin: window.__intro.cinematic, bars: document.getElementById('bars').classList.contains('on'), feet: window.__portalState.state.feet.toArray() }));
  const still = Math.hypot(op.feet[0] - yaw0[0], op.feet[2] - yaw0[2]) < 0.05;
  check('C1b click to play opens the letterboxed opening; W does nothing during it', playText === 'Click to play' && op.phase === 'playing' && op.cin && op.bars && still, JSON.stringify({ playText, ...op, still }));
  await page.evaluate(() => window.__skipIntro());
  const lure = await page.evaluate(() => { const p = window.__portalState.portals[0]; return { s: p.state, twin: !!p.twin, size: p.size, pos: p.pos.toArray() }; });
  // (Round 3: no platform; it lies flat on the level floor in the oculus's light, CISTERN.lure = [-0.17, 0.7, -2.1] since the hall went to 1.5x (playtest 2026-12-03).)
  check('C2 the lure lies flat on the floor in the light, both colours', lure.s === 'locked' && lure.twin && lure.size > 0.9 && lure.size < 1.4 && Math.abs(lure.pos[1] - 0.71) < 0.05 && Math.hypot(lure.pos[0] + 0.25, lure.pos[2] + 2.1) < 0.6, JSON.stringify(lure));
  // (From 4.6 m short of it, straight at it: the vanish is 3.5 m from it in index.tsx, whatever the room's size. A loaded
  // machine draws a frame or two a second and the game moves at most 1/20 s a frame, slowed near the lure: from further
  // off, 90 s of waiting ran out at 4.28 m, before it had been reached. So: nearer, and longer to wait.)
  const lurePos = lure.pos;
  await page.evaluate(([x, z]) => { const s = window.__portalState.state; s.feet.set(x + 0.3, 0.7, z + 4.6); s.vel.set(0, 0, 0); s.yaw = Math.atan2(0.3, 4.6); s.pitch = 0; }, [lurePos[0], lurePos[2]]);
  await page.keyboard.down('KeyW');
  const gone = await page.waitForFunction(() => window.__portalState.portals[0].state !== 'locked', null, { timeout: 240000, polling: 100 }).then(() => true, () => false);
  await page.keyboard.up('KeyW');
  const d = await page.evaluate(([x, z]) => { const f = window.__portalState.state.feet; return Math.hypot(f.x - x, f.z - z); }, [lurePos[0], lurePos[2]]);
  check('C3 walking toward it, it vanishes (about 3.5 m) and the power comes', gone && d > 2.4 && d < 3.8 && (await page.evaluate(() => window.__story.phase)) !== 'seek', `${gone ? 'gone' : 'still there (timed out)'} at ${d.toFixed(2)} m`);
  check('C4 no files missing', missing.length === 0, missing.slice(0, 5).join(' '));
  check('C5 no errors in the console', errors.length === 0, errors.slice(0, 3).join(' | '));
  await page.close();
}

// The workshop: the game itself from the start (the cistern, "Click to play", the opening), with the tuning sidebar on
// the right and the game's view beside it; the sidebar's controls act on the running game and "Copy settings" copies
// what changed.
async function workshop(browser) {
  console.log('\n== Workshop');
  const { page, errors, missing } = await open(browser, PORT + '/ws');
  await page.goto('https://local.test/');
  const ready = await page.waitForFunction(() => window.__portalReady, null, { timeout: 240000 }).then(() => true, () => false);
  check('W1 loads the game, in the cistern', ready && (await page.evaluate(() => window.__portalState.state.feet.y > 0.6)));
  if (!ready) return page.close();
  const lay = await page.evaluate(() => ({ side: document.querySelector('.tw')?.getBoundingClientRect().width, canvas: document.querySelector('#root canvas')?.getBoundingClientRect().width, vw: innerWidth }));
  check('W2 the sidebar is on the right, the game beside it (not under it)', lay.side > 300 && Math.abs(lay.canvas + lay.side - lay.vw) < 3, JSON.stringify(lay));
  // "Click to play" starts the opening, as in the game
  await page.waitForFunction(() => document.getElementById('load').classList.contains('ready'), null, { timeout: 30000 }).catch(() => {});
  await page.evaluate(() => document.getElementById('load').click());
  await page.waitForTimeout(600);
  check('W3 click to play opens the opening', await page.evaluate(() => window.__intro.phase === 'playing' && window.__intro.cinematic));
  // WS_SHOTS=<dir>: also keep pictures of the workshop as it plays (the opening, then the settings open)
  const SHOTS = process.env.WS_SHOTS;
  if (SHOTS) { await page.waitForTimeout(4000); await page.screenshot({ path: SHOTS + '/workshop-play.png' }); }
  // "Click to play" captured the cursor, as in the game; Esc gives it back for the sidebar (as the Play section says)
  await page.evaluate(() => document.exitPointerLock());
  await page.waitForTimeout(300);
  const sliders = await page.evaluate(() => Array.from(document.querySelectorAll('details.tw-section')).find((d) => /Mixer/.test(d.querySelector('summary').textContent))?.querySelectorAll('.dialkit-slider').length || 0);
  check('W4 the mixer has a slider per sound group', sliders >= 18, `${sliders} sliders`);
  // a change in the mixer reaches the game's levels and is counted and copied
  await page.evaluate(() => window.__mix.set('master', 0.8));
  await page.waitForTimeout(300);
  const shown = await page.evaluate(() => ({ count: document.querySelector('.tw-count').textContent, value: Array.from(document.querySelectorAll('.tw .dialkit-slider')).find((s) => /Master/.test(s.textContent))?.querySelector('.dialkit-slider-value')?.textContent }));
  check('W5 a mixer change shows and is counted', /80/.test(shown.value || '') && /1 changed/.test(shown.count), JSON.stringify(shown));
  // the music's piece, from its segmented control
  const piece = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('.tw .dialkit-segmented-button')).find((x) => x.textContent === 'Cistern' && x.closest('details')?.querySelector('summary')?.textContent.includes('Music')); b?.click(); return !!b; });
  await page.waitForTimeout(300);
  await page.locator('.tw-primary').click({ timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(300);
  const copied = await page.evaluate(() => window.__copiedSettings || '');
  console.log('      copied:\n' + copied.replace(/^/gm, '        '));
  if (SHOTS) {
    await page.evaluate(() => { for (const d of document.querySelectorAll('details.tw-section')) d.open = /Music|Body|Choices/.test(d.querySelector('summary').textContent); });
    await page.waitForTimeout(400);
    await page.screenshot({ path: SHOTS + '/workshop-settings.png' });
  }
  check('W6 "Copy settings" copies what changed, readably', piece && /Master 80%/.test(copied) && /piece The Cistern/.test(copied), JSON.stringify(copied));
  await page.locator('.tw-quiet', { hasText: 'Reset' }).click({ timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(300);
  check('W7 Reset puts everything back', await page.evaluate(() => window.__mix.get('master') === 1 && /defaults/.test(window.__tuner.settingsText())));
  // the story jumps work, and nothing pressed in the sidebar captures the cursor
  const goPower = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('.tw .dialkit-button')).find((x) => x.textContent === 'Go to the power'); b?.click(); return !!b; });
  const power = goPower && await page.waitForFunction(() => window.__story.phase !== 'seek', null, { timeout: 90000, polling: 200 }).then(() => true, () => false);
  check('W8 Play › "Go to the power" takes you to the lure and the power comes', power, await page.evaluate(() => window.__story.phase));
  if (SHOTS) {
    // after the opening (its letterbox gone): the view fills everything left of the sidebar; and the header with a
    // double-digit count, which must not wrap
    await page.waitForTimeout(6000);
    await page.evaluate(() => { for (const g of ['music', 'stairBed', 'cisternBed', 'drips', 'portal', 'hum', 'steps', 'land', 'wade', 'body', 'door', 'voice']) window.__mix.set(g, 0.9); for (const d of document.querySelectorAll('details.tw-section')) d.open = /Mixer/.test(d.querySelector('.tw-section-title').textContent); });
    await page.waitForTimeout(500);
    await page.screenshot({ path: SHOTS + '/workshop-after-opening.png' });
    const head = await page.evaluate(() => ({ count: document.querySelector('.tw-count').textContent, lines: Math.round(document.querySelector('.tw-count').getBoundingClientRect().height / 20), bars: getComputedStyle(document.querySelector('#bars i')).transform, canvas: (() => { const r = document.querySelector('#root canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })() }));
    console.log('      after the opening:', JSON.stringify(head));
    await page.evaluate(() => window.__tuner.resetAll());
  }
  check('W9 a press in the sidebar does not capture the cursor', await page.evaluate(() => !document.pointerLockElement));
  check('W10 no files missing', missing.length === 0, missing.slice(0, 5).join(' '));
  check('W11 no errors in the console', errors.length === 0, errors.slice(0, 3).join(' | '));
  await page.close();
}

(async () => {
  const which = process.argv[2] || 'all';
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  if (which === 'all' || which === 'game') await game(browser);
  if (which === 'all' || (which === 'game' && !process.env.QSTOP) || which === 'cistern') await cistern(browser); // QA probe: QSTOP stops after G10b
  if (which === 'all' || which === 'workshop') await workshop(browser);
  await browser.close();
  fs.writeFileSync(S + '/tools/last-requested.txt', [...requested].sort().join('\n') + '\n');
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed${failed.length ? ' — FAILED: ' + failed.map(f => f.name.split(' ')[0]).join(', ') : ''}`);
  process.exit(failed.length ? 1 : 0);
})();

// The top door both ways (user: "you should be able to go back until the door starts closing"):
//   node tools/cg.js tools/twoway.js <out>   with INIT=tools/fixedstep.js (ROOT=<build>)
// From 0.6 m before the top threshold, W held: through (a*), turn round, back out through the bottom doorway (b*), turn,
// through again (c*); then on into the room clear of the slab, wait (big steps), the slab closes (w*), turn round to it and
// walk at it (d*): it must hold. Every crossing: the 3 frames before and 3 after (1/60 s steps). log.json: feet, phase, views.
const fs = require('fs');
module.exports = async (page, OUT) => {
  page.setDefaultTimeout(300000);
  await page.evaluate(() => window.__skipIntro && window.__skipIntro());
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.__storyCtl && window.__storyCtl.skip && window.__storyCtl.skip());
  await page.waitForFunction(() => window.__story && window.__story.phase === 'free', null, { timeout: 30000 }).catch(() => console.log('story not free'));
  await page.evaluate(() => { const d = document.querySelector('.dev'); if (d) d.style.display = 'none'; });
  const ex = await page.evaluate(() => { const p = window.__portalState.portals[2]; return { pos: p.pos.toArray(), n: p.normal.toArray() }; });
  const thr = [ex.pos[0] + ex.n[0] * 0.6, 4.4, ex.pos[2] + ex.n[2] * 0.6];
  const set = (f, yaw, pitch) => page.evaluate(([f, yaw, pitch]) => { const s = window.__portalState.state; if (f) { s.feet.set(...f); s.vel.set(0, 0, 0); } s.yaw = yaw; s.pitch = pitch; }, [f, yaw, pitch]);
  await set([thr[0], 4.4, thr[2] + 0.9], 0, -0.06);
  await page.waitForTimeout(+(process.env.WAIT || 5000));
  await set([thr[0], 4.4, thr[2] + 0.9], 0, -0.06);
  await page.evaluate(() => window.__fixed.start());
  const step = async (ms) => { await page.evaluate((m) => window.__fixed.step(m), ms); await page.waitForTimeout(40); };
  const info = () => page.evaluate(() => { const s = window.__portalState.state; const d = window.__doorLoop; return { feet: s.feet.toArray().map((v) => +v.toFixed(3)), yaw: +s.yaw.toFixed(3), phase: d.phase, open: +d.open.toFixed(3), backs: d.backs, views: (window.__portalViews || []).slice(0, 2) }; });
  const log = [];
  const shot = async (name) => { await page.screenshot({ path: `${OUT}/${name}.png` }); const i = await info(); log.push({ shot: name, ...i }); return i; };
  // walk W until the phase changes, shooting the 3 frames before (kept in a ring) and the 3 after
  const cross = async (tag, want) => {
    await page.keyboard.down('KeyW');
    const ring = [];
    for (let f = 0; f < 120; f++) {
      await step();
      const i = await info();
      const buf = await page.screenshot();
      ring.push({ buf, i }); if (ring.length > 3) ring.shift();
      if (i.phase === want) {
        ring.forEach((r, k) => { fs.writeFileSync(`${OUT}/${tag}-${k - ring.length + 1}.png`, r.buf); log.push({ shot: `${tag}${k - ring.length + 1}`, ...r.i }); });
        for (let k = 1; k <= 2; k++) { await step(); await shot(`${tag}+${k}`); }
        await page.keyboard.up('KeyW');
        console.log(tag, 'crossed at frame', f, JSON.stringify(i));
        return true;
      }
    }
    await page.keyboard.up('KeyW');
    console.log(tag, 'did NOT cross', JSON.stringify(await info()));
    return false;
  };
  const turn = async () => { const i = await info(); await set(null, i.yaw + Math.PI, -0.06); await step(); };
  await cross('a', 'arrived');
  await step(); await step(); await turn(); await shot('a-turned');
  await cross('b', 'back');
  await step(); await turn(); await shot('b-turned');
  await cross('c', 'arrived');
  // on into the room, clear of the slab's path, and wait
  await page.keyboard.down('KeyW'); for (let k = 0; k < 30; k++) await step(); await page.keyboard.up('KeyW');
  await shot('c-in');
  let closingAt = -1;
  for (let k = 0; k < 200; k++) {
    await step(50);
    const i = await info();
    if (closingAt < 0 && i.phase === 'closing') { closingAt = k; await turn(); await shot('w-start'); }
    if (closingAt >= 0 && (k - closingAt) % 25 === 12) await shot(`w${k}`);
    if (i.phase === 'closed') { await shot('w-shut'); break; }
  }
  // walk at the shut doorway: it must hold
  await page.keyboard.down('KeyW'); for (let k = 0; k < 60; k++) await step(); await page.keyboard.up('KeyW');
  await shot('d-against');
  fs.writeFileSync(`${OUT}/log.json`, JSON.stringify({ thr, log }).replace(/\},\{/g, '},\n{'));
  console.log('done', JSON.stringify(await info()));
};

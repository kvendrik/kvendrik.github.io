// Door light, the frame-latch (portals.tsx relatch): node tools/cg.js tools/latch.js <out>, INIT=tools/fixedstep.js
// With the door view's fill forced up (window.__doorFill.flat = FLAT, as WebGPU High's 1.8), walk W through the top
// door: the 3 frames before and 3 after the crossing (x-3..x+3). log.json: per frame, the mean luma of strips of the
// main frame away from the door view (left and right 12% of the screen, bottom 10%), and of the door patch (middle).
const fs = require('fs');
module.exports = async (page, OUT) => {
  page.setDefaultTimeout(300000);
  await page.evaluate(() => window.__skipIntro && window.__skipIntro());
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.__storyCtl && window.__storyCtl.skip && window.__storyCtl.skip());
  await page.waitForFunction(() => window.__story && window.__story.phase === 'free', null, { timeout: 30000 }).catch(() => console.log('story not free'));
  await page.evaluate(() => { const d = document.querySelector('.dev'); if (d) d.style.display = 'none'; });
  if (process.env.EVAL) await page.evaluate(process.env.EVAL);
  const FLAT = +(process.env.FLAT || 1.8);
  await page.evaluate((f) => { window.__doorFill.flat = f; }, FLAT);
  const ex = await page.evaluate(() => { const p = window.__portalState.portals[2]; return { pos: p.pos.toArray(), n: p.normal.toArray() }; });
  const set = (f, yaw, pitch) => page.evaluate(([f, yaw, pitch]) => { const s = window.__portalState.state; if (f) { s.feet.set(...f); s.vel.set(0, 0, 0); } s.yaw = yaw; s.pitch = pitch; }, [f, yaw, pitch]);
  await set([ex.pos[0], 4.4, ex.pos[2] + 1.6], 0, -0.1);
  await page.waitForTimeout(+(process.env.WAIT || 5000));
  await page.evaluate(() => window.__fixed.start());
  const step = async (ms) => { await page.evaluate((m) => window.__fixed.step(m), ms); await page.waitForTimeout(40); };
  const measure = (buf) => page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const W = img.width, H = img.height;
    const mean = (x0, y0, x1, y1) => { const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return +(s / (d.length / 4)).toFixed(1); };
    return { left: mean(0, 0, W * 0.12 | 0, H), right: mean(W * 0.88 | 0, 0, W, H), floor: mean(0, H * 0.9 | 0, W, H), mid: mean(W * 0.4 | 0, H * 0.3 | 0, W * 0.6 | 0, H * 0.6 | 0) };
  }, buf.toString('base64'));
  const info = () => page.evaluate(() => ({ phase: window.__doorLoop.phase, z: +window.__portalState.state.feet.z.toFixed(3), views: (window.__portalViews || []).slice(0, 2), entry: window.__entryDoor && { open: +window.__entryDoor.open.toFixed(3), glow: window.__entryDoor.glow, i: window.__entryDoor.light && +window.__entryDoor.light.intensity.toFixed(2), at: window.__entryDoor.light && window.__entryDoor.light.position.toArray().map((v) => +v.toFixed(2)) } }));
  const log = [];
  // still, door in view: flat 1 vs FLAT (the main frame round the door must not change)
  for (const f of [1, FLAT]) { await page.evaluate((f) => { window.__doorFill.flat = f; }, f); await step(); await step(); const buf = await page.screenshot(); fs.writeFileSync(`${OUT}/still-${f}.png`, buf); const m = await measure(buf); log.push({ still: f, ...m }); console.log('still', f, JSON.stringify(m)); }
  await set([ex.pos[0], 4.4, ex.pos[2] + 1.0], 0, -0.1); await step();
  await page.keyboard.down('KeyW');
  const ring = [];
  for (let f = 0; f < 150; f++) {
    await step();
    const i = await info(); const buf = await page.screenshot();
    ring.push({ buf, i }); if (ring.length > +(process.env.RING || 3)) ring.shift();
    if (i.phase === 'arrived') {
      for (let k = 0; k < ring.length; k++) { const r = ring[k]; const n = k - ring.length + 1; fs.writeFileSync(`${OUT}/x${n}.png`, r.buf); const m = await measure(r.buf); log.push({ shot: `x${n}`, ...r.i, ...m }); console.log(`x${n}`, JSON.stringify(m)); }
      for (let k = 1; k <= 3; k++) { await step(); const buf = await page.screenshot(); fs.writeFileSync(`${OUT}/x+${k}.png`, buf); const m = await measure(buf); log.push({ shot: `x+${k}`, ...(await info()), ...m }); console.log(`x+${k}`, JSON.stringify(m)); }
      break;
    }
  }
  await page.keyboard.up('KeyW');
  fs.writeFileSync(`${OUT}/log.json`, JSON.stringify(log).replace(/\},\{/g, '},\n{'));
  console.log('done');
};

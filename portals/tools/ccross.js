// Walking out through the top door: the approach, the last frame before the threshold and the first after, then the
// slab coming down behind. node tools/cg.js tools/ccross.js <out>   (FILL=1.8 GAIN=1 to set the door view's light)
module.exports = async (page, OUT) => {
  page.setDefaultTimeout(300000);
  await page.evaluate(() => window.__skipIntro && window.__skipIntro());
  await page.evaluate(() => { location.hash = 'dev'; }); await page.waitForTimeout(500);
  await page.evaluate(() => Array.from(document.querySelectorAll('.dev button')).find(x => x.textContent === 'Skip the intro')?.click());
  await page.evaluate(() => { location.hash = ''; });
  await page.waitForFunction(() => window.__story && window.__story.phase === 'free', null, { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => { const d = document.querySelector('.dev'); if (d) d.style.display = 'none'; });
  if (process.env.FILL || process.env.GAIN) await page.evaluate(([f, g]) => { if (f) window.__doorFill.value = +f; if (g) window.__doorFill.gain = +g; }, [process.env.FILL, process.env.GAIN]);
  const exit = await page.evaluate(() => window.__portalState.portals[2].pos.toArray());
  const put = (z, yaw = 0, pitch = -0.05) => page.evaluate(([x, y, z, yaw, pitch]) => {
    const s = window.__portalState.state; s.feet.set(x, y, z); s.vel.set(0, 0, 0); s.yaw = yaw; s.pitch = pitch;
  }, [exit[0], 4.4, z, yaw, pitch]);
  const W = +(process.env.WAIT || 3500);
  const info = () => page.evaluate(() => [window.__portalViews, window.__doorLoop && window.__doorLoop.phase, window.__portalState.state.feet.toArray().map((v) => +v.toFixed(2))]);
  const p = exit[2];
  for (const [id, z] of [['a-3m', p + 3], ['b-1m', p + 1.2], ['c-0.4m', p + 0.45], ['d-before', p + 0.12]]) {
    await put(z); await page.waitForTimeout(W);
    await page.screenshot({ path: `${OUT}/${id}.png` });
    console.log(id, JSON.stringify(await info()));
  }
  // over the threshold: a step's worth of speed, and the first frames on the other side
  // (walk on, W held, until the game says you've arrived: a slow headless frame rate can't be raced)
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => window.__doorLoop && window.__doorLoop.phase === 'arrived', null, { polling: 16, timeout: 300000 });
  await page.keyboard.up('KeyW');
  await page.evaluate(() => { const s = window.__portalState.state; s.vel.set(0, 0, 0); });
  await page.screenshot({ path: `${OUT}/e-after.png` });
  console.log('e-after', JSON.stringify(await info()));
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/f-after-2s.png` });
  console.log('f-after-2s', JSON.stringify(await info()));
  // walk on in, turn round, and watch the slab come down
  await page.evaluate(() => { const s = window.__portalState.state; s.feet.z -= 1.2; s.vel.set(0, 0, 0); s.yaw = Math.PI; s.pitch = 0.0; });
  // (headless runs at a frame or two a second and the game clamps a frame to 1/20 s: wait on the game's own clock)
  const shot = async (id) => { await page.screenshot({ path: `${OUT}/${id}.png` }); console.log(id, JSON.stringify(await info()), await page.evaluate(() => window.__doorLoop.open.toFixed(2))); };
  await page.waitForTimeout(1500); await shot('g-turned');
  await page.waitForFunction(() => window.__doorLoop.phase === 'closing', null, { timeout: 600000 }); await shot('h-starts');
  await page.waitForFunction(() => window.__doorLoop.open < 0.55, null, { timeout: 600000 }); await shot('i-half');
  await page.waitForFunction(() => window.__doorLoop.open < 0.15, null, { timeout: 600000 }); await shot('j-nearly');
  await page.waitForFunction(() => window.__doorLoop.phase === 'closed', null, { timeout: 600000 }); await shot('k-thud');
  await page.waitForTimeout(2500); await shot('l-settled');
};

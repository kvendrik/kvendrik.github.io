// The top door's reveal where its passage meets the one seen through it (user: "why does the light stop so abruptly at a
// doorway"): node tools/cg.js tools/dseam.js <out>  (ROOT=<build>; GLOWS=26,30 tries the entry's daylight at each, on a
// build that has window.__entryDoor). Also the start (the shut entry behind you) and the shut entry itself, unchanged.
module.exports = async (page, OUT) => {
  page.setDefaultTimeout(300000);
  const WAIT = +(process.env.WAIT || 6000);
  await page.evaluate(() => window.__skipIntro && window.__skipIntro());
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.__storyCtl && window.__storyCtl.skip && window.__storyCtl.skip());
  await page.waitForFunction(() => window.__story && window.__story.phase === 'free', null, { timeout: 120000 }).catch(() => console.log('story not free'));
  await page.evaluate(() => { const d = document.querySelector('.dev'); if (d) d.style.display = 'none'; });
  const G = 4.4, W = 0.7;
  const door = [
    ['door-reveal-e', [9.3, G, -8.9], [7.4, 5.5, -10.4]],
    ['door-seam', [7.9, G, -8.4], [5.53, 6.0, -10.6]],
    ['door-front', [6.83, G, -7.4], [6.83, 5.9, -10.4]]
  ];
  const other = [
    ['start', [0, W, 8.8], [0, 1.6, 2.0]],
    ['entry-back', [0, W, 4.0], [0, 1.4, 9.8]]
  ];
  const put = (f, a) => page.evaluate(([f, a]) => {
    const s = window.__portalState.state;
    s.feet.set(f[0], f[1], f[2]); s.vel.set(0, 0, 0);
    const e = [f[0], f[1] + 1.62, f[2]], d = [a[0] - e[0], a[1] - e[1], a[2] - e[2]];
    s.yaw = Math.atan2(-d[0], -d[2]); s.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
  }, [f, a]);
  const shot = async (id, feet, at) => {
    await put(feet, at); await page.waitForTimeout(WAIT); await put(feet, at); await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/${id}.png` });
    const info = await page.evaluate(() => ({ feet: window.__portalState.state.feet.toArray().map((v) => +v.toFixed(2)), views: window.__portalViews, glow: window.__entryDoor ? [window.__entryDoor.glow, window.__entryDoor.light && +window.__entryDoor.light.intensity.toFixed(2), window.__entryDoor.light && window.__entryDoor.light.position.toArray().map((v) => +v.toFixed(2))] : null }));
    console.log('shot', id, JSON.stringify(info));
  };
  const only = (process.env.VIEWS || '').split(',').filter(Boolean);
  const keep = ([id]) => !only.length || only.includes(id);
  for (const [id, f, a] of other.filter(keep)) await shot(id, f, a);
  const glows = (process.env.GLOWS || '').split(',').filter(Boolean).map(Number);
  const has = await page.evaluate(() => !!window.__entryDoor);
  for (const g of has && glows.length ? glows : [null]) {
    if (g !== null) await page.evaluate((g) => { window.__entryDoor.glow = g; }, g);
    for (const [id, f, a] of door.filter(keep)) await shot(g === null ? id : `${id}-g${g}`, f, a);
  }
};

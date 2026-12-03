module.exports = async (page, OUT) => {
  await page.waitForFunction(() => document.getElementById('load').classList.contains('ready'), null, { timeout: 20000 });
  const a = await page.evaluate(() => ({ play: document.getElementById('play').textContent.trim(), intro: window.__intro.phase }));
  await page.evaluate(() => document.getElementById('load').click());
  await page.waitForTimeout(3000);
  const b = await page.evaluate(() => ({ intro: window.__intro.phase, t: window.__intro.t, cin: window.__intro.cinematic, bars: document.getElementById('bars').className, feet: window.__portalState.state.feet.toArray().map(v => +v.toFixed(2)) }));
  await page.screenshot({ path: OUT + '/smoke.png' });
  console.log(JSON.stringify({ a, b }));
};

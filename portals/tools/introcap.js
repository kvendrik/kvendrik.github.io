module.exports = async (page, OUT) => {
  await page.waitForFunction(() => document.getElementById('load').classList.contains('ready'), null, { timeout: 20000 });
  await page.waitForTimeout(2600);
  await page.screenshot({ path: `${OUT}/i0-click.png` });
  await page.evaluate(() => document.getElementById('load').click());
  const marks = [1.0, 3.0, 5.7, 7.5, 9.6, 12.1, 12.8];
  for (const m of marks) {
    await page.waitForFunction((m) => window.__intro.t >= m || window.__intro.phase === 'done', m, { timeout: 300000 });
    const st = await page.evaluate(() => ({ t: +window.__intro.t.toFixed(2), ph: window.__intro.phase, yaw: +window.__portalState.state.yaw.toFixed(2), pitch: +window.__portalState.state.pitch.toFixed(2) }));
    await page.screenshot({ path: `${OUT}/i-${String(m).replace('.', '_')}.png` });
    console.log(m, JSON.stringify(st));
  }
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${OUT}/i-end.png` });
  console.log('end', await page.evaluate(() => JSON.stringify({ ph: window.__intro.phase, bars: document.getElementById('bars').className })));
};

module.exports = async (page, OUT) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 2000 });
  await page.evaluate(() => { window.__lt = []; new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); window.__readyAt = performance.now(); });
  await cdp.send('Profiler.start');
  await page.waitForTimeout(30000);
  const { profile } = await cdp.send('Profiler.stop');
  const lt = await page.evaluate(() => ({ readyAt: Math.round(window.__readyAt), lt: window.__lt.filter(x => x[0] > window.__readyAt - 2000) }));
  console.log('longtasks after ready', JSON.stringify(lt));
  const self = new Map(); const byId = new Map(profile.nodes.map(n => [n.id, n]));
  const dt = profile.timeDeltas; const total = {};
  profile.samples.forEach((id, i) => { const n = byId.get(id); const k = n.callFrame.functionName + ' @' + (n.callFrame.url.split('/').pop()) + ':' + n.callFrame.lineNumber; self.set(k, (self.get(k) || 0) + (dt[i] || 0)); });
  const top = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25);
  for (const [k, v] of top) console.log((v / 1000).toFixed(0).padStart(7), 'ms', k);
  require('fs').writeFileSync(OUT + '/prof.cpuprofile', JSON.stringify(profile));
};

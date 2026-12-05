// Checks a release folder the way the public site serves it.
//   node tools/sitecheck.js <repo>/public [OUTDIR]
// Serves it as https://kvendrik.test/, opens /portals/ and /portals/workshop/, and plays a little of each. It fails on
// any file that is missing, any request to another host, and any page error.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3] || 'sitecheck');
fs.mkdirSync(OUT, { recursive: true });
const NOISE = /GL Driver|Feedback loop|THREE\.Clock|WebGPU is not available|GPU stall|AudioContext/;
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.md': 'text/markdown', '.txt': 'text/plain', '.woff2': 'font/woff2', '.css': 'text/css', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
let fail = 0;
const say = (ok, msg) => { if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); };

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  for (const [name, url] of [['game', '/portals/'], ['workshop', '/portals/workshop/']]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
    const missing = [], foreign = [], errors = [], served = new Set(), untagged = new Set();
    page.on('console', (m) => { if (m.type() === 'error' && !NOISE.test(m.text())) errors.push(m.text().slice(0, 200)); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 200)));
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (u.hostname !== 'kvendrik.test') { foreign.push(u.href); return route.abort(); }
      let p = decodeURIComponent(u.pathname);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { missing.push(p); return route.fulfill({ status: 404, body: 'not found' }); }
      served.add(p);
      if (!u.searchParams.has('v') && !/\.(html|md)$/.test(p)) untagged.add(p);
      return route.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream' });
    });
    await page.goto('https://kvendrik.test' + url);
    // the loader: wait for "Click to play" (or the page's own ready flag), then click
    const t0 = Date.now();
    await page.waitForFunction(() => document.querySelector('#load.ready') || window.__portalReady || window.__workshopReady, null, { timeout: +(process.env.READY_MS || 240000) }).catch(() => {});
    const ready = await page.evaluate(() => !!(document.querySelector('#load.ready') || window.__portalReady || window.__workshopReady));
    say(ready, `${name}: ready in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    await page.mouse.click(400, 380).catch(() => {});
    await page.waitForTimeout(15000);
    await page.screenshot({ path: path.join(OUT, `${name}.png`), timeout: 120000 }).catch((e) => console.log(`NOTE  ${name}: no screenshot (${e.message.split("\n")[0]})`));
    say(untagged.size === 0, `${name}: every file requested with ?v=${untagged.size ? ' — missing on ' + untagged.size + ': ' + [...untagged].slice(0, 12).join(', ') : ''}`);
    say(missing.length === 0, `${name}: no missing files${missing.length ? ' — ' + [...new Set(missing)].slice(0, 15).join(', ') : ''}`);
    say(foreign.length === 0, `${name}: no third-party requests${foreign.length ? ' — ' + [...new Set(foreign)].slice(0, 10).join(', ') : ''}`);
    say(errors.length === 0, `${name}: no page errors${errors.length ? ' — ' + errors.slice(0, 5).join(' | ') : ''}`);
    fs.writeFileSync(path.join(OUT, `${name}-served.txt`), [...served].sort().join('\n') + '\n');
    await page.close();
  }
  // the text files
  for (const f of ['portals/credits.md', 'portals/llms.md', 'portals/llms/SKILL.md', 'portals/llms/RESEARCH.md']) say(fs.existsSync(path.join(ROOT, f)), `exists: /${f}`);
  await browser.close();
  console.log(fail ? `${fail} FAILED` : 'ALL PASS');
  process.exit(fail ? 1 : 0);
})();

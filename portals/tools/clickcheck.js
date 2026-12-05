// node tools/clickcheck.js <repo>/public [x,y]   (through tools/bslot.sh)
// Loads the released game page, clicks once at the given point, and logs the loader's class over 40 s.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2]); const [X, Y] = (process.argv[3] || '400,380').split(',').map(Number);
const T = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.ktx2': 'application/octet-stream' };
(async () => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const page = await b.newPage({ viewport: { width: 1280, height: 760 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
  await page.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.hostname !== 'kvendrik.test') return r.abort();
    let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'nf' });
    return r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'application/octet-stream' }); });
  const t0 = Date.now(); await page.goto('https://kvendrik.test/portals/');
  await page.waitForFunction(() => document.querySelector('#load.ready'), null, { timeout: 400000 });
  console.log('ready', ((Date.now() - t0) / 1000) | 0, 's; loader:', await page.evaluate(() => document.getElementById('load').className));
  await page.mouse.click(X, Y);
  for (let i = 0; i < 12; i++) { await page.waitForTimeout(5000); console.log(`+${(i + 1) * 5}s loader:`, await page.evaluate(() => { const l = document.getElementById('load'); return l.className + ' play-opacity=' + getComputedStyle(document.getElementById('play') || l).opacity + ' story=' + (window.__story && window.__story.phase); })); }
  await page.screenshot({ path: path.join(path.dirname(process.argv[1]), 'click-after.png'), timeout: 120000 }).catch((e) => console.log('no shot', e.message.split('\n')[0]));
  console.log('errors', JSON.stringify(errs)); await b.close();
})();

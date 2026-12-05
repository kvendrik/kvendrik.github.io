// Drives the real game build (<root>/port/out, or ROOT) under the artifact host's fetch rules, like regress.js, and runs a script on it.
//   node tools/cg.js <script.js> <outdir> [hash]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
// The working copy's root: PORTALS_ROOT, else the folder above this script. The builds are in <root>/port/out and
// port/ws there, or in <root>/out and <root>/ws in a checkout of the repository's portals/ folder.
const S = process.env.PORTALS_ROOT || path.resolve(__dirname, '..');
const PORT = fs.existsSync(path.join(S, 'port', 'src')) ? path.join(S, 'port') : S;
const ROOT = process.env.ROOT || PORT + '/out';
const NOISE = /GL Driver|Feedback loop|THREE\.Clock|WebGPU is not available|GPU stall/;
const [SCRIPT, OUT, HASH = ''] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: +(process.env.W || 1100), height: +(process.env.H || 680) } });
  page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !NOISE.test(m.text())) console.log('CONSOLE', m.type(), m.text().slice(0, 300)); });
  page.on('pageerror', e => console.log('PAGEERROR', e.message.slice(0, 400), process.env.STACK ? '\n' + (e.stack || '').slice(0, 1500) : '')); // (QA: STACK=1 adds the stack)
  page.on('requestfailed', r => { if (!/local\.test|jsdelivr/.test(r.url()) || true) console.log('REQFAIL', r.url().slice(0, 120), r.failure() && r.failure().errorText); });
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.hostname === 'cdn.jsdelivr.net') {
      const rel = u.pathname.replace(/^\/npm\/three@[^/]+\//, '');
      const f = [PORT + '/node_modules/three', S + '/npm/node_modules/three'].map(r => path.join(r, rel)).find(fs.existsSync);
      return f ? route.fulfill({ body: fs.readFileSync(f), contentType: 'application/javascript' }) : route.fulfill({ status: 404 });
    }
    if (u.hostname === 'local.test') {
      const f = path.join(ROOT, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname));
      if (!fs.existsSync(f)) { console.log('MISSING', u.pathname); return route.fulfill({ status: 404, body: 'nf' }); }
      let body = fs.readFileSync(f);
      if (f.endsWith('index.html')) body = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + body + '</body></html>';
      const headers = f.endsWith('index.html') ? { 'Content-Security-Policy': "connect-src 'self' https://cdn.jsdelivr.net" } : {};
      const ct = { '.js': 'application/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.txt': 'text/plain', '.html': 'text/html', '.png': 'image/png' }[path.extname(f)] || 'application/octet-stream';
      return route.fulfill({ body, contentType: ct, headers });
    }
    return route.abort();
  });
  // (INIT=<file>: a script run in the page before any of its own, e.g. tools/fixedstep.js)
  // (QA: several, comma-separated, in order: INIT=tools/fixedstep.js,tools/qalog.js)
  if (process.env.INIT) for (const f of process.env.INIT.split(',')) await page.addInitScript({ path: path.resolve(f) });
  const t0 = Date.now();
  await page.goto('https://local.test/' + (HASH ? '#' + HASH : ''));
  await page.waitForFunction(() => window.__portalReady || window.__workshop, null, { timeout: 240000 });
  console.log('ready in', Date.now() - t0, 'ms');
  await page.waitForTimeout(+(process.env.SETTLE || 6000));
  // (QA: a script that stops early still closes the browser)
  try { await require(path.resolve(SCRIPT))(page, OUT); } catch (e) { console.log('SCRIPT STOPPED', e.message); }
  await browser.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });

const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
(async () => {
  const ROOT = process.argv[2]; const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const [VW, VH, DSF] = (process.env.VIEW || '1100,680,1').split(',').map(Number);
  const page = await browser.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF || 1 });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.text().slice(0, 200)); });
  await page.route('**/*', route => { const u = new URL(route.request().url());
    if (u.hostname === 'cdn.jsdelivr.net') { const rel = u.pathname.replace(/^\/npm\/three@[^/]+\//, ''); const f = [ROOT + '/../node_modules/three'].map(r => path.join(r, rel)).find(fs.existsSync); return f ? route.fulfill({ body: fs.readFileSync(f), contentType: 'application/javascript' }) : route.fulfill({ status: 404 }); }
    if (u.hostname === 'local.test') { const f = path.join(ROOT, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) { console.log('404', u.pathname); return route.fulfill({ status: 404 }); } let body = fs.readFileSync(f); if (f.endsWith('index.html')) body = '<!doctype html><html><body>' + body + '</body></html>'; return route.fulfill({ body, contentType: f.endsWith('.js') ? 'application/javascript' : undefined }); }
    return route.abort(); });
  await page.goto('https://local.test/' + (process.env.HASH || ''));
  await page.waitForFunction(() => window.__portalReady, null, { timeout: 400000 });
  console.log('ready');
  await require(process.argv[3])(page, process.argv[4]);
  await browser.close();
})();

// Model thumbnails for the pickers (Studio M3; ASSETS.md "Import records"): each model rendered by the Models page's own
// renderer (ws/models/, its grey studio, its first view), headless, written to out/assets/thumbs/<id>.png (256 × 256),
// published with the assets (assets/thumbs/…). The Levels page's asset drawer shows them. Then the registry: the files
// of `image:model-thumbs` and each model's `import.thumb`.
//   tools/bslot.sh node tools/thumbs.js [id,id…]        every model the drawer offers when left out
// Run it after adding or changing a model (tools/importModel.mjs runs it for the model it adds), then
// node tools/check.mjs. Serves the page like tools/mvshot.js (under the host's fetch rules: no third-party requests).
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const S = path.resolve(process.env.PORTALS_ROOT || path.join(__dirname, '..'));
const PORT = fs.existsSync(path.join(S, 'port/src')) ? path.join(S, 'port') : S;
const WS = path.resolve(process.env.WS_DIR || path.join(PORT, 'ws'));
const OUT = path.resolve(process.env.OUT_DIR || path.join(PORT, 'out'));
const REG = path.join(PORT, 'assets/registry.json');
const SIZE = 256, SHOT = 384; // rendered at 384 px square, scaled down (smoother edges than SwiftShader's own)

const reg = () => JSON.parse(fs.readFileSync(REG, 'utf8'));
// as modellib.mjs placeable() and modelImport.ts placeableModels()
const placeable = (e) => e.kind === 'model' && e.files.length > 0 && e.shipped !== false && ((e.viewer && e.viewer.kind) || 'gltf') === 'gltf' && !!(e.import && e.import.size);

async function shoot(ids) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const done = [];
  try {
    const page = await browser.newPage({ viewport: { width: SHOT, height: SHOT } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (u.hostname !== 'local.test') return route.abort();
      const f = path.join(WS, decodeURIComponent(u.pathname).replace(/\/$/, '/index.html'));
      if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
      let body = fs.readFileSync(f);
      if (f.endsWith('index.html')) body = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + body + '</body></html>';
      const ct = { '.js': 'application/javascript', '.json': 'application/json', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' }[path.extname(f)] || 'application/octet-stream';
      return route.fulfill({ body, contentType: ct, headers: f.endsWith('index.html') ? { 'Content-Security-Policy': "connect-src 'self'" } : {} });
    });
    // the studio as a thumbnail wants it: textured, no grid or bounds, the mid backdrop (the viewer's own prefs key)
    await page.addInitScript(() => localStorage.setItem('ws-viewer', JSON.stringify({ shading: 'textured', wire: false, grid: false, bounds: false, backdrop: 'mid', light: 40, height: 45, exposure: 1 })));
    await page.goto(`https://local.test/models/#model=${ids[0]}`);
    await page.waitForFunction(() => window.__viewer && window.__modelsPage, null, { timeout: 300000 });
    // the model alone: the stage's title, tool bar, hints and the folded sidebar's tab hidden
    await page.addStyleTag({ content: '.mv-top,.mv-bar,.mv-help,.mv-wait,.tw{display:none!important}' });
    fs.mkdirSync(path.join(OUT, 'assets/thumbs'), { recursive: true });
    const sharp = require(require.resolve('sharp', { paths: [PORT] }));
    for (const id of ids) {
      const t0 = Date.now();
      await page.evaluate((id) => window.__viewer.open(id), id);
      const ok = await page.waitForFunction((id) => window.__viewer.state().model === id && /ready|error/.test(window.__viewer.state().status), id, { timeout: 180000 }).then(() => true, () => false);
      const st = await page.evaluate(() => window.__viewer.state().status);
      if (!ok || st !== 'ready') {
        console.log(`${id}: ${ok ? st : 'timed out'}, no thumbnail`);
        continue;
      }
      const r0 = await page.evaluate(() => window.__viewer.renders());
      // the viewer draws on demand: wait for the frame after ready (its contact shadow), not a stream of them
      await page.waitForFunction((r0) => window.__viewer.renders() >= r0 + 1, r0, { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(800);
      const png = await page.locator('.mv-stage').screenshot();
      const file = path.join(OUT, 'assets/thumbs', `${id}.png`);
      await sharp(png).resize(SIZE, SIZE, { fit: 'cover' }).png({ compressionLevel: 9, palette: false }).toFile(file);
      done.push(id);
      console.log(`${id}: ${path.relative(S, file)} (${(fs.statSync(file).size / 1024).toFixed(0)} KB, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    }
    if (errors.length) console.log('page errors:', errors.slice(0, 5).join(' | '));
  } finally {
    await browser.close();
  }
  return done;
}

// The registry: image:model-thumbs lists every thumbnail on disk; each model's record names its own.
function record() {
  const r = reg();
  const dir = path.join(OUT, 'assets/thumbs');
  const have = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort() : [];
  let e = r.entries.find((x) => x.id === 'image:model-thumbs');
  if (!e) {
    e = { id: 'image:model-thumbs', kind: 'image', label: 'Model thumbnails', files: [], source: { site: 'own', licence: 'LicenseRef-each-model', note: 'Renders of the models, each under its own model\'s licence and credit (credits.md, Models).' }, tags: ['thumbs', 'models'], credits: 'none', note: 'Each model in the Models page\'s grey studio, 256 px (tools/thumbs.js): the Levels page\'s asset drawer.' };
    const last = r.entries.map((x) => x.kind).lastIndexOf('image');
    r.entries.splice(last >= 0 ? last + 1 : r.entries.length, 0, e);
  }
  e.files = have.map((f) => `assets/thumbs/${f}`);
  for (const m of r.entries.filter((x) => x.kind === 'model' && x.import)) {
    const t = `assets/thumbs/${m.id.slice(6)}.png`;
    if (have.includes(`${m.id.slice(6)}.png`)) m.import.thumb = t;
    else delete m.import.thumb;
  }
  fs.writeFileSync(REG, JSON.stringify(r, null, 2) + '\n');
  console.log(`registry: image:model-thumbs has ${have.length} thumbnail(s)`);
}

(async () => {
  const named = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const want = named.length ? named[0].split(',') : reg().entries.filter(placeable).map((e) => e.id.slice(6));
  if (!process.argv.includes('--registry-only')) await shoot(want);
  record();
})().catch((e) => {
  console.log('FATAL', e.message);
  process.exit(1);
});

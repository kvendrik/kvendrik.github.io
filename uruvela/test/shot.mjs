// Headless stills. node test/shot.mjs OUT.jpg [--q=high --w=960 --h=540 --scale=1 --frames=6] "js that returns before the frames; ..." ["next shot js"]
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { launch, options, serve } from './browser.mjs';

const args = process.argv.slice(2),
  opt = options(args),
  [out, ...js] = args.filter((a) => !a.startsWith('--')),
  srv = serve(),
  b = await launch(),
  pg = await b.newPage({
    viewport: { width: +(opt.w || 960), height: +(opt.h || 540) },
    deviceScaleFactor: +(opt.scale || 1),
  });
let errs = 0,
  up = false,
  die;
const dead = new Promise((f) => (die = f));
pg.on('pageerror', (e) => {
  errs++;
  console.log('ERR', (e.stack || e.message).slice(0, 1500));
  if (!up) die('failed before ready');
});
pg.on('console', (m) => {
  if (m.type() == 'error' || m.type() == 'warning') {
    const t = m.text();
    if (/GPU stall|swiftshader|software WebGL/i.test(t)) return;
    if (errs++ < 6) console.log(m.type(), t.slice(0, 1800));
  }
});
const t0 = Date.now();
await pg.goto(`${srv.url}?dev&silent&q=${opt.q || 'high'}&dpr=${opt.scale || 1}${opt.url || ''}`);
{
  const r = await Promise.race([
    pg.waitForFunction('window.U&&U.ready', null, { timeout: 90000 }),
    dead,
  ]);
  if (r == 'failed before ready') {
    console.log(r);
    await b.close();
    process.exit(1);
  }
}
up = true;
console.log('ready', Date.now() - t0, 'ms');
const files = [];
for (let i = 0; i < js.length; i++) {
  const t = Date.now();
  const r = await pg.evaluate(
    async ([c, n]) => {
      const r = await (0, eval)(`(async()=>{${c}})()`);
      for (let i = 0; i < n; i++) U.frame(1 / 60);
      const g = U.R.gl;
      g.finish();
      g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4));
      return r ?? { calls: U.R.r.info.render.calls, tris: U.R.r.info.render.triangles };
    },
    [js[i], +(opt.frames || 6)],
  );
  const f = js.length > 1 ? out.replace(/(\.\w+)$/, `_${i}$1`) : out;
  fs.writeFileSync(
    f,
    await pg.screenshot({
      type: f.endsWith('png') ? 'png' : 'jpeg',
      ...(f.endsWith('png') ? {} : { quality: 90 }),
    }),
  );
  files.push(f);
  console.log(i, JSON.stringify(r), Date.now() - t, 'ms');
}
if (js.length > 1) {
  const c = +(opt.cols || 2);
  execFileSync('montage', [
    ...files,
    '-tile',
    `${c}x`,
    '-geometry',
    '+3+3',
    '-background',
    '#111',
    out,
  ]);
}
await b.close();
srv.close();

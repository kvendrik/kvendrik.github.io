// Plays the whole night in a headless browser, through the real mouse and the real clock of the game, without drawing every frame.
// node test/play.mjs [--audio] [--act=2]      exits 1 if anything is wrong
import { launch, options, serve } from './browser.mjs';

const opt = options(process.argv.slice(2)),
  missing = [],
  srv = serve(missing),
  b = await launch('--autoplay-policy=no-user-gesture-required'),
  pg = await b.newPage({ viewport: { width: 320, height: 200 } }),
  bad = [],
  ok = [];
pg.on('pageerror', (e) => bad.push('error: ' + (e.stack || e.message).slice(0, 600)));
pg.on('console', (m) => {
  if (m.type() == 'error' && !/swiftshader|GPU stall/i.test(m.text()))
    bad.push('console: ' + m.text().slice(0, 300));
});
const check = (name, v) => {
  (v ? ok : bad).push(name);
  console.log((v ? '  ok   ' : '  FAIL ') + name);
};
await pg.goto(`${srv.url}?dev&q=low&dpr=1${opt.audio == null ? '&silent' : ''}`);
await pg.waitForFunction('window.U&&U.ready', null, { timeout: 90000 });
await pg.evaluate(() => {
  // let game time run without drawing; what was shown and played is written down
  U.input.lock = () => {};
  U.seen = { say: [], truth: [], factor: [], hint: [], whisper: [] };
  for (const k of Object.keys(U.seen)) {
    const f = U.ui[k].bind(U.ui);
    U.ui[k] = (...a) => {
      if (a[0]) U.seen[k].push(k == 'truth' ? a[0] + ': ' + a[1] : a[0]);
      return f(...a);
    };
  }
  U.go = (sec, stop) => {
    const f = stop && new Function('U', 'return ' + stop),
      dt = 1 / 30;
    let t = 0;
    for (; t < sec && !(f && f(U)); t += dt) {
      U.game.update(dt, U.input.poll(dt));
      U.world(dt);
    }
    return +t.toFixed(1);
  };
});
const go = (s, stop) => pg.evaluate(([s, stop]) => U.go(s, stop), [s, stop]),
  ev = (f) => pg.evaluate(f),
  down = async () => {
    await pg.mouse.down();
    await pg.waitForTimeout(150);
  },
  up = () => pg.mouse.up(),
  click = async () => {
    await pg.mouse.down();
    await pg.mouse.up();
    await pg.waitForTimeout(130);
  };
let total = 0;
const act = async (n, f) => {
  if (opt.act && +opt.act != n) return;
  console.log(`Act ${n}`);
  if (opt.act && n > 1) await ev(`U.play(${n})`);
  const c0 = await ev(() => U.game.clock);
  await f();
  const t = (await ev(() => U.game.clock)) - c0;
  total += t;
  console.log(`  ${t.toFixed(0)} s`);
};
await pg.mouse.move(160, 100);
if (!opt.act || opt.act == 1) {
  await pg.click('#begin');
  check('Begin starts the game', await ev(() => U.state == 'play' && U.game.act == 1));
}

await act(1, async () => {
  await go(3);
  await down();
  const w = await go(60, 'U.game.now&&U.game.now.st=="fall"');
  check(`holding walks to the tree and a leaf falls (${w} s)`, w < 45);
  await up();
  await go(4.2);
  await down();
  await go(4);
  const a = await ev(() => ({ ...U.game.now }));
  check('holding catches the leaf', a.st == 'held');
  check('it ages while held', a.life > 0.3 && a.A > 0.1);
  await up();
  await go(0.5);
  check('letting go drops it', await ev(() => U.game.now.st == 'drop'));
  const A1 = await ev(() => U.game.now.A);
  await go(9, 'U.game.now.st=="fall"');
  check(
    'another falls, and the evening is not younger',
    (await ev(() => U.game.now.st == 'fall')) && (await ev(() => U.game.now.A)) >= A1,
  );
  await go(4);
  await down();
  const t = await go(60, 'U.seen.truth.length>0');
  check(
    `held to the end, it is dust: "${await ev(() => U.seen.truth[0])}" (${t} s)`,
    /^Dukkha/.test(await ev(() => U.seen.truth[0] || '')),
  );
  await up();
  await go(40, 'U.game.act==2');
  await go(0.1);
  check('then he sits down', await ev(() => U.game.act == 2 && U.body.visible));
});
await act(2, async () => {
  await go(9);
  const l0 = await ev(() => U.fire.level);
  for (let i = 0; i < 6; i++) {
    await click();
    await go(2.6);
  }
  const s = await ev(() => ({ ...U.game.now }));
  check(
    `feeding makes the fire and the storm grow (${l0.toFixed(2)} to ${s.level.toFixed(2)}, storm ${s.S.toFixed(2)})`,
    s.level > l0 + 0.6 && s.S > 0.6,
  );
  check('it whispers back', await ev(() => U.seen.whisper.length == 3));
  const t = await go(40, 'U.seen.truth.some(x=>/^Samudaya/.test(x))');
  check(`the second truth (${t} s later)`, t < 40);
  await go(60, 'U.game.act==3');
  check('not feeding it lets it end', await ev(() => U.game.act == 3));
});
await act(3, async () => {
  await go(30);
  check('sitting still brings the deer to graze', await ev(() => U.deer.goal > 3));
  await ev(() => {
    U.input.lx = 900 * 0.0019;
    U.go(0.3);
  });
  check('moving disturbs it', await ev(() => U.deer.goal == 1.5));
  const t = await go(120, 'U.seen.truth.some(x=>/^Nirodha/.test(x))');
  check(`stillness brings the third truth (${t} s)`, t < 80);
  check(
    'the fire is out, the deer grazes, the star is up',
    await ev(() => U.fire.level < 0.02 && U.deer.goal > 3 && U.night.V.uK.value > 0.05),
  );
  await go(20, 'U.seen.hint.includes("earth")');
  await down();
  await go(8, 'U.G.uTouch.value.w>=0');
  check('holding touches the earth', await ev(() => U.G.uTouch.value.w >= 0));
  await up();
  await go(40, 'U.game.act==4');
  check('dawn comes', await ev(() => U.game.act == 4));
});
await act(4, async () => {
  await go(6.5);
  let n = 0;
  while ((await ev(() => U.game.now.n)) < 8 && n++ < 24) {
    await down();
    await go(3.4);
    await up();
    await go(5.2);
  }
  check(
    `eight breaths walk the path (${n} used, z ${await ev(() => U.rig.z.toFixed(1))})`,
    n <= 10 && (await ev(() => U.rig.z)) < -35,
  );
  check('each breath names one part of it', await ev(() => new Set(U.seen.factor).size == 8));
  await go(30, 'U.seen.truth.some(x=>/^Magga/.test(x))');
  check(
    `the fourth truth: "${await ev(() => U.seen.truth.at(-1))}"`,
    /^Magga/.test(await ev(() => U.seen.truth.at(-1) || '')),
  );
  await go(40, 'U.state=="end"');
  check('and the end', await ev(() => U.state == 'end'));
  await pg.waitForTimeout(1500);
  await pg.click('#replay');
  check('Begin again starts over', await ev(() => U.game.act == 1 && U.state == 'play'));
});
if (!opt.act) {
  await pg.keyboard.press('Escape');
  check('Esc pauses', await ev(() => U.state == 'pause'));
  await pg.click('#resume');
  check('and resumes', await ev(() => U.state == 'play'));
  console.log(`Whole night: ${Math.floor(total / 60)} min ${Math.round(total % 60)} s`);
}
{
  const lost = await ev(() =>
    [...new Set(U.snd.log.map((x) => x[1]))].filter((n) => !U.snd.meta[n]),
  );
  check(
    `every sound asked for exists (${await ev(() => new Set(U.snd.log.map((x) => x[1])).size)}) ${lost}`,
    !lost.length,
  );
}
{
  // light falls right only if every surface is stored facing the way its triangles do
  const facing = await ev(async () => {
    const out = {},
      V3 = U.THREE.Vector3;
    for (const name of ['tree', 'body', 'hand', 'deer', 'buffalo', 'woman', 'boy']) {
      const { p, n, i, meta } = await U.bin(name),
        N = p.length / 3,
        { ext } = meta.box || meta.p,
        two = n.length == N * 2,
        at = (k) => new V3(p[k * 3] * ext[0], p[k * 3 + 1] * ext[1], p[k * 3 + 2] * ext[2]),
        sum = Array.from({ length: N }, () => new V3());
      for (let t = 0; t < i.length; t += 3) {
        const [a, b, c] = [i[t], i[t + 1], i[t + 2]].map(at),
          f = b.sub(a).cross(c.sub(a));
        for (let k = 0; k < 3; k++) sum[i[t + k]].add(f);
      }
      const off = sum.map((s, k) => {
        const m = new V3(...n.subarray(k * (two ? 2 : 3), k * (two ? 2 : 3) + (two ? 2 : 3)));
        if (two) {
          m.divideScalar(127);
          m.z = 1 - Math.abs(m.x) - Math.abs(m.y);
          const u = Math.max(-m.z, 0);
          m.x += m.x >= 0 ? -u : u;
          m.y += m.y >= 0 ? -u : u;
        }
        return (m.angleTo(s) * 180) / Math.PI;
      });
      out[name] = Math.round(off.sort((a, b) => a - b)[N >> 1]);
    }
    return out;
  });
  check(
    `surfaces face the way they are shaped (degrees off: ${Object.entries(facing)
      .map((x) => x.join(' '))
      .join(', ')})`,
    Object.values(facing).every((x) => x < 15),
  );
}
check(
  'nothing missing from the server ' + missing.filter((x) => !/favicon/.test(x)).join(' '),
  !missing.filter((x) => !/favicon/.test(x)).length,
);
await b.close();
srv.close();
for (const x of bad.filter((x) => /^(error|console)/.test(x))) console.log(x);
console.log(`${ok.length} passed, ${bad.length} failed`);
process.exit(bad.length ? 1 : 0);

// Loads the night, runs the frame loop, and wires the title, pause and end to the game.
import * as THREE from 'three';
import { Renderer, G, post, quality, setQuality } from './engine/renderer.js';
import { bin, tex, texArray, progress } from './engine/assets.js';
import { Sound } from './engine/audio.js';
import { buildTerrain, buildGroundMap, height, pathX, fordX, WATER } from './world/terrain.js';
import { buildTree } from './world/tree.js';
import { buildGrass, buildLitter } from './world/cover.js';
import { Sky } from './world/sky.js';
import { buildFar, buildRiver } from './world/far.js';
import { Night } from './world/night.js';
import { Lotus, Birds, Smoke } from './world/life.js';
import { Arm } from './actors/arm.js';
import { Leaf, Dust } from './actors/leaf.js';
import { Fire } from './actors/fire.js';
import { Body, SIT, EYE } from './actors/body.js';
import { Creature } from './actors/creatures.js';
import { Input } from './input.js';
import { Rig } from './rig.js';
import { UI } from './ui.js';
import { Game } from './game.js';

const qs = new URLSearchParams(location.search),
  dev = qs.has('dev'),
  $ = (s) => document.querySelector(s),
  canvas = $('canvas'),
  coarse = matchMedia('(pointer:coarse)').matches;
const mem = {
    get() {
      try {
        return JSON.parse(localStorage.uruvela || '{}');
      } catch {
        return {};
      }
    },
    set(o) {
      try {
        localStorage.uruvela = JSON.stringify({ ...mem.get(), ...o });
      } catch {}
    },
  },
  opt = {
    detail: 'Automatic',
    calm: matchMedia('(prefers-reduced-motion:reduce)').matches,
    mute: false,
    ...mem.get(),
  };
const input = new Input(canvas),
  ui = new UI(input),
  fail = () => {
    $('#title').classList.remove('on');
    $('#no').style.display = 'grid';
  };
function tier() {
  // how much to build: phones and small graphics chips get less grass and smaller shadows
  if (qs.get('q')) return qs.get('q');
  const was = mem.get().tier;
  if (was && opt.detail != 'High' && Date.now() - was.at < 12e8) return was.name; // measured on an earlier visit
  if (coarse) return Math.min(screen.width, screen.height) > 740 ? 'medium' : 'low';
  const c = document.createElement('canvas').getContext('webgl2'),
    x = c?.getExtension('WEBGL_debug_renderer_info'),
    n = x ? c.getParameter(x.UNMASKED_RENDERER_WEBGL) : '';
  c?.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|basic render|u?hd graphics/i.test(n)
    ? 'low'
    : /iris|mali|adreno|radeon(\(tm\)|™)? graphics/i.test(n)
      ? 'medium'
      : 'high';
}
setQuality(tier());
let R;
try {
  R = new Renderer(canvas);
  if (!R.gl || !(R.gl instanceof WebGL2RenderingContext)) throw 0;
} catch (e) {
  fail();
  throw e;
}
const scene = new THREE.Scene(),
  casters = new THREE.Scene(),
  veils = new THREE.Scene(),
  late = new THREE.Scene(),
  air = new THREE.Scene(),
  fireCasters = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(50, 1, 0.05, 4200);
camera.rotation.order = 'YXZ';

function noiseTex() {
  const n = 256,
    a = new Uint8Array(n * n * 4);
  const oct = (seed, f0) => {
    const o = new Float32Array(n * n);
    let amp = 1,
      tot = 0;
    for (let k = 0, f = f0; k < 5; k++, f *= 2, amp *= 0.55) {
      const g = new Float32Array(f * f);
      let s = seed * 7919 + k * 104729 + 1;
      for (let i = 0; i < f * f; i++) {
        s = (s * 1664525 + 1013904223) >>> 0;
        g[i] = s / 4294967296;
      }
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const u = (x / n) * f,
            v = (y / n) * f,
            i = Math.floor(u),
            j = Math.floor(v),
            p = u - i,
            q = v - j,
            a1 = p * p * (3 - 2 * p),
            b1 = q * q * (3 - 2 * q),
            A = g[(j % f) * f + (i % f)],
            B = g[(j % f) * f + ((i + 1) % f)],
            C = g[((j + 1) % f) * f + (i % f)],
            E = g[((j + 1) % f) * f + ((i + 1) % f)];
          o[y * n + x] += amp * (A + (B - A) * a1 + (C - A) * b1 + (A - B - C + E) * a1 * b1);
        }
      tot += amp;
    }
    let lo = 1e9,
      hi = -1e9;
    for (let i = 0; i < n * n; i++) {
      lo = Math.min(lo, o[i]);
      hi = Math.max(hi, o[i]);
    }
    return o.map((v) => (v - lo) / (hi - lo));
  };
  [
    [1, 4],
    [2, 4],
    [3, 16],
    [4, 32],
  ].forEach(([s, f], c) => {
    const o = oct(s, f);
    for (let i = 0; i < n * n; i++) a[i * 4 + c] = o[i] * 255;
  });
  const t = new THREE.DataTexture(a, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

async function boot() {
  G.uNoise.value = noiseTex();
  const w = quality.name == 'low' ? 4096 : undefined;
  const [
    T,
    K,
    tD,
    tN,
    barkD,
    barkN,
    bark2D,
    leafF,
    leafT,
    leafD,
    leafX,
    cA,
    cN,
    H,
    hD,
    hO,
    hN,
    skinN,
    linen,
    fireT,
    B,
    ST,
    dB,
    bB,
    wB,
    yB,
    s1,
    s2,
    s3,
  ] = await Promise.all([
    bin('tree'),
    bin('skies'),
    texArray(
      [0, 1, 2, 3].map((i) => `g${i}_d.jpg`),
      2048,
    ),
    texArray(
      [0, 1, 2, 3].map((i) => `g${i}_n.jpg`),
      2048,
    ),
    tex('bark_d.jpg', { repeat: 1, sized: 1 }),
    tex('bark_n.jpg', { repeat: 1, sized: 1 }),
    tex('bark2_d.jpg', { repeat: 1 }),
    tex('leaf_fresh.jpg'),
    tex('leaf_trans.jpg'),
    tex('leaf_dry.jpg'),
    tex('leaf_data.jpg'),
    tex('cards_a.webp', { aniso: 4 }),
    tex('cards_n.jpg', { aniso: 4 }),
    bin('hand'),
    tex('hand_d.webp'),
    tex('hand_o.jpg'),
    tex('hand_n.jpg'),
    tex('skin_n.jpg', { repeat: 1 }),
    tex('linen.jpg', { repeat: 1 }),
    tex('fire.jpg'),
    bin('body'),
    bin('stars'),
    bin('deer'),
    bin('buffalo'),
    bin('woman'),
    bin('boy'),
    ...['sunset', 'dusk', 'day'].map((k) =>
      tex(`sky_${k}.jpg`, { mips: false, wrapS: 1, ...(w ? { w, h: w / 4 } : {}) }),
    ),
  ]);
  const low = (k) => {
    const [h, w] = K[k].shape,
      t = new THREE.DataTexture(K[k], w, h, THREE.RGBAFormat, THREE.HalfFloatType);
    t.wrapS = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  };
  const sky = new Sky(K.meta, {
    sunset: { img: s1, low: low('sunset') },
    dusk: { img: s2, low: low('dusk') },
    day: { img: s3, low: low('day') },
  });
  {
    const t = new THREE.DataTexture(T.ground, 128, 128, THREE.RedFormat, THREE.UnsignedByteType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    G.uGroundVis.value = t;
  }
  buildGroundMap();
  scene.add(buildTerrain(tD, tN));
  const tx = { barkD, barkN, bark2D, leafF, leafT, leafD, leafX };
  const tree = buildTree(T, tx, scene, casters);
  const grass = buildGrass(scene);
  buildLitter(scene, casters, tx);
  buildFar(scene, casters, cA, cN);
  const river = buildRiver(scene);
  Object.assign(tx, { skinN, linen, fire: fireT });
  const ht = { handD: hD, handO: hO, handN: hN },
    arm = new Arm(H, ht, [0, B.meta.join - 0.012]).add(scene, casters, fireCasters);
  arm.visible = false;
  const body = new Body(B, H, tx, ht, arm, scene, casters),
    fire = new Fire(tx, scene, casters, fireCasters, late),
    night = new Night(ST, late, air);
  const leaf = new Leaf(tree.hero, tx).add(scene, casters);
  const mk = (k, b, o) => new Creature(k, b, scene, casters, o),
    deer = mk('deer', dB),
    deer2 = mk('deer', dB, { tint: [0.86, 0.8, 0.74] }),
    buffalo = mk('buffalo', bB),
    buffalo2 = mk('buffalo', bB, { tint: [0.8, 0.74, 0.7] }),
    woman = mk('woman', wB),
    boy = mk('boy', yB);
  const dust = new Dust(air),
    lotus = new Lotus(scene, casters),
    birds = new Birds(scene),
    smoke = new Smoke(veils);
  for (const h of [buffalo, buffalo2, woman, boy]) h.mesh.layers.enable(1);
  return {
    tree,
    grass,
    dust,
    lotus,
    birds,
    smoke,
    sky,
    river,
    arm,
    leaf,
    body,
    fire,
    night,
    deer,
    deer2,
    buffalo,
    buffalo2,
    woman,
    boy,
    herd: [deer, deer2, buffalo, buffalo2, woman, boy],
  };
}
progress.on = (p) => ui.load(p * 0.92);
const W = await boot().catch((e) => {
    fail();
    throw e;
  }),
  { sky, river, body, fire, night } = W,
  snd = new Sound(),
  rig = new Rig(camera);
snd.mute(opt.mute);
if (qs.has('silent')) snd.unlock = () => {};
rig.calm = !!opt.calm;
// who stands where at sunrise: on the ford, with the sun behind them
const shore = {
  woman: { p: [fordX(-57.6), -57.6, 192, 1] },
  boy: { p: [fordX(-59.4) + 1.9, -59.4, 165, 1] },
  buffalo: { p: [-7.6, -60.4, 118, 1], t: null, speed: 0.7 },
  buffalo2: { p: [7.2, -63.5, 215, 0.92], t: null, speed: 0.6 },
};
const game = new Game({ W, ui, input, snd, rig, camera, sky, shore, scene, casters });
const size = () => {
  R.size(innerWidth, innerHeight, +(qs.get('dpr') || devicePixelRatio));
  if (state == 'pause') frame(0);
};
function world(dt) {
  // everything that moves by itself
  G.uTime.value += dt * game.rate;
  G.uWind.value.w = G.uTime.value;
  sky.apply(R);
  const expo = (post.uExpo.value *= game.pupil);
  fire.update(dt, expo);
  R.fireAt = fire.proj;
  body.update();
  for (const h of W.herd) h.update(dt);
  W.dust.update(dt);
  W.birds.update(dt);
  W.smoke.update();
  night.update(expo, camera, R.h || innerHeight);
}
function draw(dt) {
  camera.aspect = R.css[0] / R.css[1];
  camera.updateProjectionMatrix();
  W.grass.update(camera);
  G.uCam.value.copy(camera.position);
  W.tree.update();
  river.U.tR.value = R.refl.textures[0];
  R.render({
    scene,
    mirror: true,
    casters,
    fireCasters,
    veils,
    late,
    air,
    camera,
    sunOn: sky.sunOn,
    waterY: WATER,
    dt,
  });
}
const frame = (dt) => {
  world(dt);
  draw(dt);
};
const tick = (dt) => {
  game.update(dt, input.poll(dt));
  frame(dt);
};

// ---- title, play, pause, end
let state = 'title',
  locked = false;
const body$ = document.body.classList;
function play(n) {
  snd.unlock();
  state = 'play';
  ui.title(false);
  ui.end(false);
  ui.lay('#pause', false);
  ui.clear();
  body$.add('play');
  input.clear();
  input.on = true;
  input.lock();
  document.activeElement?.blur();
  game.fromTitle = game.act == 0 && n == 1;
  game.next = null;
  game.start(n);
  R.reset = game.fromTitle ? 0 : 1;
}
function pause(b) {
  if (b == (state == 'pause') || (b && state != 'play')) return;
  state = b ? 'pause' : 'play';
  input.on = !b;
  input.clear();
  snd.pause(b);
  ui.pause(b);
  body$.toggle('play', !b);
  if (b) document.exitPointerLock?.();
  else input.lock();
}
function toTitle() {
  ui.pause(false);
  ui.end(false);
  ui.clear();
  snd.pause(false);
  state = 'title';
  input.on = false;
  body$.remove('play');
  document.exitPointerLock?.();
  game.start(0);
  R.reset = 1;
  ui.title(true);
}
game.onEnd = () => {
  state = 'end';
  ui.clear();
  input.on = false;
  input.clear();
  body$.remove('play');
  document.exitPointerLock?.();
  ui.end(true);
};
let from = false;
const settings = (b) => {
  from = b;
  ui.pause(b, true);
};
const begin = (n) => (e) => {
  if (!e.detail) input.lastKind = 'keys';
  play(n);
};
$('#begin').onclick = $('#replay').onclick = begin(1);
document.querySelectorAll('[data-s]').forEach((b) => (b.onclick = begin(+b.dataset.s)));
$('#set').onclick = () => settings(true);
$('#gear').onclick = () => pause(true);
$('#resume').onclick = () => (from ? settings(false) : pause(false));
$('#again').onclick = toTitle;
const show = () => {
  $('#sound em').textContent = snd.muted ? 'Off' : 'On';
  $('#detail em').textContent = opt.detail;
  $('#calm em').textContent = rig.calm ? 'Still' : 'Natural';
};
show();
$('#sound').onclick = () => {
  snd.mute(!snd.muted);
  opt.mute = snd.muted;
  mem.set({ mute: opt.mute });
  show();
};
$('#calm').onclick = () => {
  rig.calm = !rig.calm;
  opt.calm = rig.calm;
  mem.set({ calm: opt.calm });
  show();
};
$('#detail').onclick = () => {
  const L = ['Automatic', 'High', 'Low'];
  opt.detail = L[(L.indexOf(opt.detail) + 1) % 3];
  mem.set({ detail: opt.detail });
  pace.apply();
  size();
  show();
};
document.addEventListener('pointerlockchange', () => {
  if (!input.locked && locked && state == 'play') pause(true);
  locked = input.locked;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !dev) pause(true);
});
addEventListener('keydown', (e) => {
  if (e.repeat || $('#credits').classList.contains('on')) return;
  if (e.code == 'Escape' || e.code == 'KeyP') {
    if (from) settings(false);
    else pause(state == 'play');
  }
  if (e.code == 'KeyM') $('#sound').click();
});

// The size of the picture follows the frame rate: smaller until it moves smoothly, then carefully larger again.
const pace = {
  t: [], // the last frame times
  rest: 0, // time a new size gets before it is judged
  next: 0, // time until a larger size is tried
  back: 0, // the size before a step up that is still on trial
  up: 0, // was the last step one up?
  wait: 4e4, // time after a step up that did not last; longer each time
  was: 0, // the frame time before the last step down
  from: 1, // the last size that made a difference
  vain: 0, // steps down that made none
  bad: 0,
  act: 0,
  own: 0, // a pace that no size improves: a 30 fps battery saver, a slow processor
  apply() {
    R.scale = opt.detail == 'Low' ? 0.58 : opt.detail == 'High' ? 1 : R.scale || 1;
    this.t = [];
  },
  down(size) {
    R.scale = size;
    this.next = this.up ? this.wait : 5e3;
    if (this.up) this.wait *= 2;
    this.up = this.back = 0;
  },
  add(ms) {
    if (opt.detail != 'Automatic' || dev) return;
    if (this.act != game.act) {
      this.act = game.act; // another scene may be easier to draw
      this.wait = 4e4;
      this.next = 5e3;
    }
    this.next -= ms;
    this.rest -= ms;
    if (this.rest > 0 || this.t.push(ms) < (this.back ? 30 : 45)) return;
    // the usual frame; much longer ones are hitches, which a smaller picture would not cure
    const mid = this.t.sort((a, b) => a - b)[this.t.length >> 1],
      usual = this.t.filter((a) => a < mid * 2.5),
      m = usual.reduce((a, b) => a + b) / usual.length,
      s = R.scale;
    this.t = [];
    if (m < this.own * 0.8) this.own = 0;
    const goal = this.own || 16.7;
    if (m < goal * (this.own ? 1.2 : 1.05)) {
      this.back = this.was = this.vain = this.bad = 0;
      if (s == 1 || this.next > 0) return;
      this.back = s;
      this.up = 1;
      this.next = 5e3;
      R.scale = Math.min(1, s * 1.08);
    } else if (this.back) this.down(this.back);
    else if (m > 21.5 || ++this.bad > 1) {
      this.vain = m > this.was * 0.93 && this.was ? this.vain + 1 : 0;
      if (!this.vain) this.from = s;
      if (this.vain > 1) {
        this.own = m;
        this.was = this.vain = 0;
        this.next = this.wait;
        R.scale = this.from;
      } else {
        this.was = m;
        this.down(Math.max(0.45, s * Math.min(0.92, Math.max(0.68, Math.sqrt((0.93 * goal) / m)))));
      }
    }
    if (R.scale == s) return;
    this.rest = 400;
    size();
  },
};
pace.apply();
size();
addEventListener('resize', size);

// draw everything once, unseen, so that nothing has to be prepared in the middle of the night
{
  const all = [W.body, W.arm, W.leaf, W.fire, ...W.herd, W.lotus, W.birds];
  all.forEach((o) => {
    o.visible = true;
  });
  fire.on = 1;
  W.smoke.K.value = 0.01;
  for (const u of [night.U, night.V, night.F, night.M]) u.uK.value = 0.001;
  night.F.uNum.value = 1;
  W.dust.mesh.visible = true;
  if (!dev)
    for (const s of [scene, veils, late, air, casters, fireCasters])
      await R.r.compileAsync(s, camera);
  game.start(0);
  game.update(0.001, input.poll(0));
  all.forEach((o) => {
    o.visible = true;
  });
  fire.on = 1;
  frame(0.001);
  game.start(0);
  game.update(0.001, input.poll(0));
}
// slow even at half size? Then there is too much in it: build less from now on
if (!dev && !qs.get('q') && quality.name != 'low' && window.top == window) {
  const px = new Uint8Array(4),
    time = (n) => {
      const a = performance.now();
      for (let i = 0; i < n; i++) {
        frame(1 / 60);
        R.gl.readPixels(0, 0, 1, 1, R.gl.RGBA, R.gl.UNSIGNED_BYTE, px);
      }
      return (performance.now() - a) / n;
    },
    s = R.scale;
  R.scale = 0.5;
  size();
  time(3);
  const ms = time(5);
  R.scale = s;
  size();
  if (ms > 32) {
    const name = quality.name == 'high' && ms < 70 ? 'medium' : 'low';
    mem.set({ tier: { name, at: Date.now() } });
    if (mem.get().tier?.name == name) {
      location.reload();
      await new Promise(() => {});
    }
  }
}
ui.load(1);
ui.ready();
body$.add('lit');
snd.fetch();
if (qs.get('scene')) {
  ui.title(false);
  play(+qs.get('scene'));
}
globalThis.U = {
  ...W,
  W,
  game,
  input,
  snd,
  rig,
  ui,
  Arm,
  SIT,
  EYE,
  late,
  air,
  fireCasters,
  R,
  G,
  post,
  camera,
  scene,
  casters,
  THREE,
  height,
  pathX,
  bin,
  quality,
  pace,
  play,
  pause,
  frame,
  draw,
  tick,
  world,
  sim(sec, I = {}, dt = 1 / 30) {
    I = { yaw: 0, pitch: 0, f: 0, s: 0, press: false, hit: false, ...I };
    for (let t = 0; t < sec; t += dt) {
      input.idle += dt;
      game.update(dt, I);
      I.hit = false;
      world(dt);
    }
    R.reset = 1;
  },
  get state() {
    return state;
  },
  look(x, y, z, yaw, pitch, fov = 50) {
    camera.position.set(x, y, z);
    camera.rotation.set((pitch * Math.PI) / 180, (yaw * Math.PI) / 180, 0);
    camera.fov = fov;
    R.reset = 1;
  },
  ready: 1,
};
if (!dev) {
  let t0 = performance.now();
  const loop = (t) => {
    requestAnimationFrame(loop);
    const ms = t - t0;
    t0 = t;
    if (state == 'pause' || ms <= 0) return;
    pace.add(ms);
    tick(Math.min(0.05, ms / 1000));
  };
  requestAnimationFrame(loop);
}

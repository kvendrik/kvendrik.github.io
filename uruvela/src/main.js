import * as THREE from 'three';
import { Renderer, G, post, quality, setQuality } from './engine/renderer.js';
import { bin, tex, texArray, progress } from './engine/assets.js';
import { buildTerrain, buildGroundMap, height, WATER } from './world/terrain.js';
import { buildTree } from './world/tree.js';
import { buildGrass, buildLitter } from './world/cover.js';
import { Sky } from './world/sky.js';
import { buildFar, buildRiver } from './world/far.js';
import { Arm } from './actors/arm.js';
import { Leaf } from './actors/leaf.js';
import { Fire } from './actors/fire.js';
import { Body, SIT, EYE } from './actors/body.js';
import { Night } from './world/night.js';
import { Creature } from './actors/creatures.js';

const qs = new URLSearchParams(location.search), dev = qs.has('dev'); if (qs.get('q')) setQuality(qs.get('q'));
const canvas = document.querySelector('canvas'), R = new Renderer(canvas), scene = new THREE.Scene(), casters = new THREE.Scene(), late = new THREE.Scene(), fireCasters = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, .05, 4200); camera.rotation.order = 'YXZ';

function noiseTex() { const n = 256, a = new Uint8Array(n * n * 4); const oct = (seed, f0) => { const o = new Float32Array(n * n); let amp = 1, tot = 0; for (let k = 0, f = f0; k < 5; k++, f *= 2, amp *= .55) { const g = new Float32Array(f * f); let s = seed * 7919 + k * 104729 + 1; for (let i = 0; i < f * f; i++) { s = (s * 1664525 + 1013904223) >>> 0; g[i] = s / 4294967296; } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * f, v = y / n * f, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, a1 = p * p * (3 - 2 * p), b1 = q * q * (3 - 2 * q), A = g[j % f * f + i % f], B = g[j % f * f + (i + 1) % f], C = g[(j + 1) % f * f + i % f], E = g[(j + 1) % f * f + (i + 1) % f]; o[y * n + x] += amp * (A + (B - A) * a1 + (C - A) * b1 + (A - B - C + E) * a1 * b1); } tot += amp; } let lo = 1e9, hi = -1e9; for (let i = 0; i < n * n; i++) { lo = Math.min(lo, o[i]); hi = Math.max(hi, o[i]); } return o.map(v => (v - lo) / (hi - lo)); };
  [[1, 4], [2, 4], [3, 16], [4, 32]].forEach(([s, f], c) => { const o = oct(s, f); for (let i = 0; i < n * n; i++) a[i * 4 + c] = o[i] * 255; }); const t = new THREE.DataTexture(a, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }

async function boot() {
  G.uNoise.value = noiseTex(); const w = quality.name == 'low' ? 4096 : undefined;
  const [T, K, tD, tN, barkD, barkN, bark2D, leafF, leafT, leafD, leafX, cA, cN, H, hD, hO, hN, skinN, linen, fireT, B, ST, dB, bB, wB, yB, s1, s2, s3] = await Promise.all([bin('tree'), bin('skies'), texArray([0, 1, 2, 3].map(i => `g${i}_d.jpg`), 2048), texArray([0, 1, 2, 3].map(i => `g${i}_n.jpg`), 2048), tex('bark_d.jpg', { repeat: 1 }), tex('bark_n.jpg', { repeat: 1 }), tex('bark2_d.jpg', { repeat: 1 }), tex('leaf_fresh.jpg'), tex('leaf_trans.jpg'), tex('leaf_dry.jpg'), tex('leaf_data.jpg'), tex('cards_a.webp', { aniso: 4 }), tex('cards_n.jpg', { aniso: 4 }), bin('hand'), tex('hand_d.webp'), tex('hand_o.jpg'), tex('hand_n.jpg'), tex('skin_n.jpg', { repeat: 1 }), tex('linen.jpg', { repeat: 1 }), tex('fire.jpg'), bin('body'), bin('stars'), bin('deer'), bin('buffalo'), bin('woman'), bin('boy'), ...['sunset', 'dusk', 'day'].map(k => tex(`sky_${k}.jpg`, { mips: false, wrapS: 1, ...(w ? { w, h: w / 4 } : {}) }))]);
  const low = k => { const [h, w] = K[k].shape, t = new THREE.DataTexture(K[k], w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
  const sky = new Sky(K.meta, { sunset: { img: s1, low: low('sunset') }, dusk: { img: s2, low: low('dusk') }, day: { img: s3, low: low('day') } });
  { const t = new THREE.DataTexture(T.ground, 128, 128, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; G.uGroundVis.value = t; }
  buildGroundMap(); scene.add(buildTerrain(tD, tN)); const tx = { barkD, barkN, bark2D, leafF, leafT, leafD, leafX }; const tree = buildTree(T, tx, scene, casters); const grass = buildGrass(scene); buildLitter(scene, casters, tx); buildFar(scene, casters, cA, cN); const river = buildRiver(scene);
  Object.assign(tx, { skinN, linen, fire: fireT }); const ht = { handD: hD, handO: hO, handN: hN }, arm = new Arm(H, ht).add(scene, casters, fireCasters); arm.visible = false; const body = new Body(B, H, tx, ht, scene, casters, fireCasters), fire = new Fire(tx, scene, casters, fireCasters, late), night = new Night(ST, late); const leaf = new Leaf(tree.hero, tx).add(scene, casters);
  const mk = (k, b, o) => new Creature(k, b, scene, casters, o), deer = mk('deer', dB), deer2 = mk('deer', dB, { tint: [.86, .80, .74] }), buffalo = mk('buffalo', bB), buffalo2 = mk('buffalo', bB, { tint: [.8, .74, .7] }), woman = mk('woman', wB), boy = mk('boy', yB);
  return { grass, sky, river, arm, leaf, body, fire, night, deer, deer2, buffalo, buffalo2, woman, boy, herd: [deer, deer2, buffalo, buffalo2, woman, boy] };
}
const W = await boot(); const { sky, river, body, fire, night } = W; const size = () => R.size(innerWidth, innerHeight, +(qs.get('dpr') || devicePixelRatio)); size(); addEventListener('resize', size);
function frame(dt) { G.uTime.value += dt; G.uWind.value.w = G.uTime.value; sky.apply(R); const expo = post.uExpo.value; fire.update(dt, expo); R.fireAt = fire.proj; body.update(); for (const h of W.herd) h.update(dt); night.update(expo, camera, R.h || innerHeight); camera.aspect = R.css[0] / R.css[1]; camera.updateProjectionMatrix(); W.grass.update(camera); river.U.tR.value = R.refl.textures[0]; river.mesh.visible = true; R.render({ scene, mirror: camera.position.z < 3 || true, casters, fireCasters, late, camera, sunOn: sky.sunOn, waterY: WATER, dt }); }
window.U = { ...W, Arm, SIT, EYE, late, fireCasters, R, G, post, sky, camera, scene, casters, THREE, height, quality, frame, look(x, y, z, yaw, pitch, fov = 50) { camera.position.set(x, y, z); camera.rotation.set(pitch * Math.PI / 180, yaw * Math.PI / 180, 0); camera.fov = fov; R.reset = 1; }, ready: 1 };
if (!dev) { let t0 = performance.now(); const loop = t => { const dt = Math.min(.05, (t - t0) / 1000); t0 = t; frame(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }

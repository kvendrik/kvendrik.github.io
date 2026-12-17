/* Black and white for Collage: the pixel maths, in one place. The screen, the export on the main
   thread and the JPEG worker all run this same code, so the file always matches what's on screen.
   A plain script (no import/export) so it loads as a module import, with importScripts in the worker,
   and with require in Node for tests. It sets globalThis.Develop.

   Pipeline per pixel: sRGB → linear → a coloured lens filter as a channel mix (weights sum to 1, so
   greys stay put) → sRGB-encode → the look's levels → Light (a midtone curve) → Contrast (a soft
   S-curve) → the look's output black and white. Everything after the mix depends on one number, so
   it's baked into a lookup table. Noir keeps its original maths exactly (Rec.709 weights on the
   encoded values and the same curve), so collages made before don't change.

   Grain is one seeded noise field across the whole collage, measured in collage widths, so every
   photo gets the same grain and any export size samples the same field. It's laid over the photo
   with the overlay blend (strongest in the midtones, none in pure black or white) at an opacity:
   on screen that's CSS mix-blend-mode, in the export the same formula per pixel. */
(function () {
  const FILTERS = ["blue", "green", "none", "yellow", "orange", "red"];
  const NAMES = { blue: "Blue", green: "Green", none: "None", yellow: "Yellow", orange: "Orange", red: "Red" };
  // linear-light weights; each row sums to 1 (see bw-research: sky, skin, foliage checked in stops)
  const WEIGHTS = {
    none: [0.2126, 0.7152, 0.0722],
    yellow: [0.36, 0.64, 0],
    orange: [0.56, 0.48, -0.04],
    red: [0.85, 0.3, -0.15],
    green: [0.08, 0.84, 0.08],
    blue: [0, 0.4, 0.6],
  };
  // bp/wp: input black and white point; c: contrast; ob/ow: output black and white; grain 0–100;
  // size: grain size in collage widths; rough: share of the finer octave
  const LOOKS = {
    original: { color: true, grain: 0, size: 1 / 1100, rough: 0.5 },
    mono: { filter: "none", bp: 0, wp: 1, light: 0, c: 0.15, ob: 0, ow: 1, grain: 0, size: 1 / 1100, rough: 0.5 },
    silver: { filter: "yellow", bp: 0, wp: 0.96, light: 0.12, c: 0, ob: 0.035, ow: 1, grain: 18, size: 1 / 1600, rough: 0.3 },
    noir: { legacy: true, filter: "none", grain: 0, size: 1 / 1100, rough: 0.5 },
    grit: { filter: "orange", bp: 0.03, wp: 0.94, light: -0.08, c: 0.55, ob: 0, ow: 1, grain: 55, size: 1 / 750, rough: 0.7 },
  };
  const SEED = 0x2545f491;
  const AMP = 51; // full-strength grain: ±0.2 around mid-grey in the overlay layer

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const LIN = new Float64Array(256);
  for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  const enc = (y) => (y <= 0.0031308 ? 12.92 * y : 1.055 * Math.pow(y, 1 / 2.4) - 0.055);

  const lookOf = (id) => LOOKS[id] || LOOKS.noir;
  const filterOf = (look, edit) => (edit && edit.filter && WEIGHTS[edit.filter] ? edit.filter : lookOf(look).filter || "none");
  const isBW = (look) => !lookOf(look).color;
  // does this photo need developing at all? Color with no Light shows the photo as it is
  const needs = (look, edit) => isBW(look) || !!(edit && edit.light);

  // Light: a midtone curve that leaves black and white where they are
  const lightCurve = (v, L) => (L ? Math.pow(v, Math.pow(2, -0.8 * L)) : v);
  // Contrast: a soft S around mid-grey that never clips (c > 0), or a flatter, matte line (c < 0)
  function sCurve(v, c) {
    if (!c) return v;
    if (c < 0) return 0.5 + (v - 0.5) * (1 + 0.5 * c);
    const k = 1 + 1.5 * c;
    return v < 0.5 ? 0.5 * Math.pow(2 * v, k) : 1 - 0.5 * Math.pow(2 - 2 * v, k);
  }

  /* The table for one photo: { mode, w, lut }.
     mode "gamma": Noir as it always was, indexed by the Rec.709 sum of the encoded values (0–255).
     mode "linear": indexed by linear luminance in 16384 steps (fine enough for lifted shadows).
     mode "rgb": Color with Light, the same curve on each channel. */
  const tables = new Map();
  function lut(look, edit, contrast) {
    const P = lookOf(look), L = clamp(((edit && edit.light) || 0) / 100, -1, 1);
    const filter = filterOf(look, edit);
    const key = `${look}|${filter}|${L}|${P.color ? 0 : contrast || 0}`;
    let t = tables.get(key);
    if (t) return t;
    if (P.color) {
      const out = new Uint8ClampedArray(256);
      for (let i = 0; i < 256; i++) out[i] = Math.round(lightCurve(i / 255, L) * 255);
      t = { mode: "rgb", w: null, lut: out };
    } else {
      const c = clamp((P.c || 0) + (contrast || 0) / 100, -1, 1);
      const curve = (v) => {
        if (P.legacy) {
          const n = ((v - 0.5) * 1.25 + 0.5) * 0.97; // Noir: grayscale(1) contrast(1.25) brightness(.97)
          if (!L && !c) return n;
          return sCurve(lightCurve(clamp01(n), L), c);
        }
        v = clamp01((v - P.bp) / (P.wp - P.bp));
        v = sCurve(lightCurve(v, L + (P.light || 0)), c);
        return P.ob + (P.ow - P.ob) * v;
      };
      if (P.legacy && filter === "none") {
        const out = new Uint8ClampedArray(256);
        for (let l = 0; l < 256; l++) out[l] = Math.round(curve(l / 255) * 255);
        t = { mode: "gamma", w: null, lut: out };
      } else {
        const N = 16384, out = new Uint8ClampedArray(N);
        for (let i = 0; i < N; i++) out[i] = Math.round(curve(enc(i / (N - 1))) * 255);
        t = { mode: "linear", w: WEIGHTS[filter].slice(), lut: out };
      }
    }
    if (tables.size > 64) tables.clear();
    tables.set(key, t);
    return t;
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  /* Develop a rectangle of RGBA pixels from src into dst (they can be the same array). */
  function develop(src, dst, W, x0, y0, x1, y1, t) {
    const lt = t.lut;
    if (t.mode === "gamma") {
      for (let y = y0; y < y1; y++) {
        for (let i = (y * W + x0) * 4, e = (y * W + x1) * 4; i < e; i += 4) {
          const v = lt[Math.round(0.2126 * src[i] + 0.7152 * src[i + 1] + 0.0722 * src[i + 2])];
          dst[i] = dst[i + 1] = dst[i + 2] = v; dst[i + 3] = src[i + 3];
        }
      }
    } else if (t.mode === "linear") {
      const [wr, wg, wb] = t.w, N = lt.length - 1;
      for (let y = y0; y < y1; y++) {
        for (let i = (y * W + x0) * 4, e = (y * W + x1) * 4; i < e; i += 4) {
          const Y = wr * LIN[src[i]] + wg * LIN[src[i + 1]] + wb * LIN[src[i + 2]];
          const v = lt[Y <= 0 ? 0 : Y >= 1 ? N : (Y * N + 0.5) | 0];
          dst[i] = dst[i + 1] = dst[i + 2] = v; dst[i + 3] = src[i + 3];
        }
      }
    } else {
      for (let y = y0; y < y1; y++) {
        for (let i = (y * W + x0) * 4, e = (y * W + x1) * 4; i < e; i += 4) {
          dst[i] = lt[src[i]]; dst[i + 1] = lt[src[i + 1]]; dst[i + 2] = lt[src[i + 2]]; dst[i + 3] = src[i + 3];
        }
      }
    }
  }

  /* ---------- grain ---------- */
  function hash(i, j, seed) {
    let x = Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1) ^ seed;
    x ^= x >>> 16; x = Math.imul(x, 0x7feb352d); x ^= x >>> 15; x = Math.imul(x, 0x846ca68b); x ^= x >>> 16;
    return (x >>> 8) / 16777216;
  }
  // a lattice value in [-1, 1], triangular (the sum of two uniforms) so clumps read more like film
  const corner = (i, j, seed) => hash(i, j, seed) + hash(i, j, seed ^ 0x9e3779b9) - 1;

  /* One row of grain as overlay values (0–255, 128 = none): out[k] for the pixel centres
     u = u0 + (k + .5)·du, at height v, all in collage widths. pxu is one output pixel in collage widths;
     grain finer than a pixel averages out (fainter), as it would. */
  const rowA = [], rowB = [];
  function grainRow(out, n, u0, du, v, g, pxu) {
    const s = g.size, r = g.rough, m = Math.min(1, (1.25 * s) / pxu), amp = (AMP * m) / Math.hypot(1 - r, r);
    for (let o = 0; o < 2; o++) {
      const so = o ? s / 2 : s, seed = o ? (g.seed + 0x68bc21eb) | 0 : g.seed | 0, row = o ? rowB : rowA;
      const gy = v / so, j = Math.floor(gy), fy = gy - j, sy = fy * fy * (3 - 2 * fy);
      let ci = 0x7fffffff, a0 = 0, a1 = 0, b0 = 0, b1 = 0;
      for (let k = 0; k < n; k++) {
        const gx = (u0 + (k + 0.5) * du) / so, i = Math.floor(gx);
        if (i !== ci) {
          if (i === ci + 1) { a0 = b0; a1 = b1; } else { a0 = corner(i, j, seed); a1 = corner(i, j + 1, seed); }
          b0 = corner(i + 1, j, seed); b1 = corner(i + 1, j + 1, seed); ci = i;
        }
        const fx = gx - i, sx = fx * fx * (3 - 2 * fx);
        const top = a0 + (b0 - a0) * sx, bot = a1 + (b1 - a1) * sx;
        row[k] = top + (bot - top) * sy;
      }
    }
    const wa = 1 - r, wb = r;
    for (let k = 0; k < n; k++) {
      const q = 128 + Math.round(amp * (wa * rowA[k] + wb * rowB[k]));
      out[k] = q < 0 ? 0 : q > 255 ? 255 : q;
    }
  }
  const grainOf = (look, amount, W, seed = SEED) => {
    const P = lookOf(look);
    return { alpha: P.color ? 0 : clamp((amount || 0) / 100, 0, 1), size: P.size, rough: P.rough, seed, W };
  };

  /* Lay grain over a rectangle of an RGBA buffer, with the CSS overlay blend at opacity alpha.
     xOff, yOff: where the buffer sits in the whole picture (a strip, or one photo's rectangle);
     g.W: the whole picture's width in pixels. */
  let gbuf = new Uint8Array(0);
  function grain(px, W, x0, y0, x1, y1, xOff, yOff, g) {
    if (!g || !(g.alpha > 0) || x1 <= x0) return;
    const n = x1 - x0, pxu = 1 / g.W, a = g.alpha;
    if (gbuf.length < n) gbuf = new Uint8Array(n);
    for (let y = y0; y < y1; y++) {
      grainRow(gbuf, n, (x0 + xOff) * pxu, pxu, (y + yOff + 0.5) * pxu, g, pxu);
      for (let k = 0, i = (y * W + x0) * 4; k < n; k++, i += 4) {
        const gg = gbuf[k] / 255;
        for (let ch = 0; ch < 3; ch++) {
          const b = px[i + ch] / 255;
          const ov = b <= 0.5 ? 2 * b * gg : 1 - 2 * (1 - b) * (1 - gg);
          px[i + ch] = Math.round(255 * (b + a * (ov - b)));
        }
      }
    }
  }

  /* Develop and grain a rectangle in place: what the export does per photo. */
  function process(px, W, x0, y0, x1, y1, yOff, t, g) {
    if (t) develop(px, px, W, x0, y0, x1, y1, t);
    grain(px, W, x0, y0, x1, y1, 0, yOff, g);
  }

  const api = { FILTERS, NAMES, WEIGHTS, LOOKS, SEED, isBW, needs, filterOf, lut, develop, grainRow, grainOf, grain, process, enc, LIN };
  if (typeof globalThis !== "undefined") globalThis.Develop = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();

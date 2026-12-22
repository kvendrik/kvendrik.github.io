/* A streaming baseline JPEG encoder, so the collage can be saved far bigger than a canvas allows.
   iOS Safari won't make a canvas over ~16.7 million pixels, so app.mjs draws the collage in strips
   and sends each one here; this turns them into one JPEG a strip at a time and sends the bytes back.
   4:2:0 chroma, the standard Huffman tables, 300 dpi in the JFIF header. Black and white and grain
   are applied here too, per photo rectangle, with develop.js: the same code as the screen. Runs in
   Node for tests (module.exports). */
"use strict";

const ZZ = new Uint8Array([0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28,
  35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63]);
const Q_LUMA = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62,
  18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
const Q_CHROMA = [17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99];
const DC_BITS_L = [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0];
const DC_BITS_C = [0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0];
const DC_VALS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const AC_BITS_L = [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 0x7d];
const AC_VALS_L = [
  0x01, 0x02, 0x03, 0x00, 0x04, 0x11, 0x05, 0x12, 0x21, 0x31, 0x41, 0x06, 0x13, 0x51, 0x61, 0x07, 0x22, 0x71, 0x14, 0x32, 0x81, 0x91, 0xa1, 0x08,
  0x23, 0x42, 0xb1, 0xc1, 0x15, 0x52, 0xd1, 0xf0, 0x24, 0x33, 0x62, 0x72, 0x82, 0x09, 0x0a, 0x16, 0x17, 0x18, 0x19, 0x1a, 0x25, 0x26, 0x27, 0x28,
  0x29, 0x2a, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49, 0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59,
  0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6a, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x83, 0x84, 0x85, 0x86, 0x87, 0x88, 0x89,
  0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7, 0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6,
  0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3, 0xc4, 0xc5, 0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda, 0xe1, 0xe2,
  0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf1, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8, 0xf9, 0xfa];
const AC_BITS_C = [0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 0x77];
const AC_VALS_C = [
  0x00, 0x01, 0x02, 0x03, 0x11, 0x04, 0x05, 0x21, 0x31, 0x06, 0x12, 0x41, 0x51, 0x07, 0x61, 0x71, 0x13, 0x22, 0x32, 0x81, 0x08, 0x14, 0x42, 0x91,
  0xa1, 0xb1, 0xc1, 0x09, 0x23, 0x33, 0x52, 0xf0, 0x15, 0x62, 0x72, 0xd1, 0x0a, 0x16, 0x24, 0x34, 0xe1, 0x25, 0xf1, 0x17, 0x18, 0x19, 0x1a, 0x26,
  0x27, 0x28, 0x29, 0x2a, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49, 0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58,
  0x59, 0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6a, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x82, 0x83, 0x84, 0x85, 0x86, 0x87,
  0x88, 0x89, 0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7, 0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4,
  0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3, 0xc4, 0xc5, 0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda,
  0xe2, 0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8, 0xf9, 0xfa];

/* Canonical Huffman codes from a table's code-length counts. */
function huffman(bits, vals) {
  const code = new Uint16Array(256), len = new Uint8Array(256);
  let c = 0, k = 0;
  for (let l = 1; l <= 16; l++) {
    for (let i = 0; i < bits[l - 1]; i++) { code[vals[k]] = c; len[vals[k]] = l; c++; k++; }
    c <<= 1;
  }
  return { code, len };
}

/* The IJG quality scaling; the divisors fold in the AAN DCT's output scale. */
const AASF = [1, 1.387039845, 1.306562965, 1.175875602, 1, 0.785694958, 0.5411961, 0.275899379];
function quant(base, quality) {
  const s = quality < 50 ? 5000 / quality : 200 - quality * 2;
  const q = base.map((b) => Math.min(255, Math.max(1, Math.floor((b * s + 50) / 100))));
  const fd = new Float32Array(64);
  for (let i = 0; i < 64; i++) fd[i] = 1 / (q[i] * AASF[i >> 3] * AASF[i & 7] * 8);
  return { q, fd };
}

/* In-place forward DCT of one 8x8 block (natural order), AAN. */
function fdct(d) {
  for (let o = 0; o < 64; o += 8) {
    const t0 = d[o] + d[o + 7], t7 = d[o] - d[o + 7], t1 = d[o + 1] + d[o + 6], t6 = d[o + 1] - d[o + 6];
    const t2 = d[o + 2] + d[o + 5], t5 = d[o + 2] - d[o + 5], t3 = d[o + 3] + d[o + 4], t4 = d[o + 3] - d[o + 4];
    let a = t0 + t3, b = t0 - t3, c = t1 + t2, e = t1 - t2;
    d[o] = a + c; d[o + 4] = a - c;
    const z1 = (e + b) * 0.707106781;
    d[o + 2] = b + z1; d[o + 6] = b - z1;
    a = t4 + t5; c = t5 + t6; e = t6 + t7;
    const z5 = (a - e) * 0.382683433, z2 = 0.5411961 * a + z5, z4 = 1.306562965 * e + z5, z3 = c * 0.707106781;
    const z11 = t7 + z3, z13 = t7 - z3;
    d[o + 5] = z13 + z2; d[o + 3] = z13 - z2; d[o + 1] = z11 + z4; d[o + 7] = z11 - z4;
  }
  for (let o = 0; o < 8; o++) {
    const t0 = d[o] + d[o + 56], t7 = d[o] - d[o + 56], t1 = d[o + 8] + d[o + 48], t6 = d[o + 8] - d[o + 48];
    const t2 = d[o + 16] + d[o + 40], t5 = d[o + 16] - d[o + 40], t3 = d[o + 24] + d[o + 32], t4 = d[o + 24] - d[o + 32];
    let a = t0 + t3, b = t0 - t3, c = t1 + t2, e = t1 - t2;
    d[o] = a + c; d[o + 32] = a - c;
    const z1 = (e + b) * 0.707106781;
    d[o + 16] = b + z1; d[o + 48] = b - z1;
    a = t4 + t5; c = t5 + t6; e = t6 + t7;
    const z5 = (a - e) * 0.382683433, z2 = 0.5411961 * a + z5, z4 = 1.306562965 * e + z5, z3 = c * 0.707106781;
    const z11 = t7 + z3, z13 = t7 - z3;
    d[o + 40] = z13 + z2; d[o + 24] = z13 - z2; d[o + 8] = z11 + z4; d[o + 56] = z11 - z4;
  }
}

function createEncoder(W, H, quality = 92, dpi = 300) {
  if (W < 1 || H < 1 || W > 65535 || H > 65535) throw new Error("size");
  const L = quant(Q_LUMA, quality), C = quant(Q_CHROMA, quality);
  const dcL = huffman(DC_BITS_L, DC_VALS), acL = huffman(AC_BITS_L, AC_VALS_L);
  const dcC = huffman(DC_BITS_C, DC_VALS), acC = huffman(AC_BITS_C, AC_VALS_C);

  let buf = new Uint8Array(1 << 20), pos = 0, acc = 0, nbits = 0;
  const room = (n) => {
    if (pos + n <= buf.length) return;
    const nb = new Uint8Array(Math.max(buf.length * 2, pos + n));
    nb.set(buf.subarray(0, pos)); buf = nb;
  };
  const byte = (b) => { buf[pos++] = b; };
  const word = (w) => { buf[pos++] = w >> 8; buf[pos++] = w & 255; };
  // bits into the entropy-coded stream, with 0xFF stuffed by a zero byte
  const put = (code, len) => {
    acc = (acc << len) | code; nbits += len;
    while (nbits >= 8) {
      const b = (acc >>> (nbits - 8)) & 255;
      buf[pos++] = b;
      if (b === 255) buf[pos++] = 0;
      nbits -= 8;
    }
    acc &= (1 << nbits) - 1;
  };

  // headers: SOI, JFIF, quantization tables, frame, Huffman tables, scan
  room(1024);
  word(0xffd8);
  word(0xffe0); word(16); for (const ch of "JFIF") byte(ch.charCodeAt(0)); byte(0); byte(1); byte(1); byte(1); word(dpi); word(dpi); byte(0); byte(0);
  word(0xffdb); word(132);
  byte(0); for (let k = 0; k < 64; k++) byte(L.q[ZZ[k]]);
  byte(1); for (let k = 0; k < 64; k++) byte(C.q[ZZ[k]]);
  word(0xffc0); word(17); byte(8); word(H); word(W); byte(3);
  byte(1); byte(0x22); byte(0); byte(2); byte(0x11); byte(1); byte(3); byte(0x11); byte(1);
  const tables = [[0x00, DC_BITS_L, DC_VALS], [0x10, AC_BITS_L, AC_VALS_L], [0x01, DC_BITS_C, DC_VALS], [0x11, AC_BITS_C, AC_VALS_C]];
  word(0xffc4); word(2 + tables.reduce((s, t) => s + 17 + t[2].length, 0));
  for (const [id, bits, vals] of tables) { byte(id); for (const b of bits) byte(b); for (const v of vals) byte(v); }
  word(0xffda); word(12); byte(3); byte(1); byte(0x00); byte(2); byte(0x11); byte(3); byte(0x11); byte(0); byte(63); byte(0);

  const zz = new Int32Array(64);
  const Y = [new Float32Array(64), new Float32Array(64), new Float32Array(64), new Float32Array(64)];
  const CB = new Float32Array(64), CR = new Float32Array(64);
  let pY = 0, pCb = 0, pCr = 0, rowsDone = 0;

  const block = (d, fd, prev, dc, ac) => {
    fdct(d);
    for (let k = 0; k < 64; k++) { const i = ZZ[k], v = d[i] * fd[i]; zz[k] = v > 0 ? (v + 0.5) | 0 : (v - 0.5) | 0; }
    const diff = zz[0] - prev;
    if (diff === 0) put(dc.code[0], dc.len[0]);
    else {
      const a = diff < 0 ? -diff : diff, cat = 32 - Math.clz32(a);
      put(dc.code[cat], dc.len[cat]);
      put(diff < 0 ? diff + (1 << cat) - 1 : diff, cat);
    }
    let last = 63;
    while (last > 0 && zz[last] === 0) last--;
    let run = 0;
    for (let k = 1; k <= last; k++) {
      const v = zz[k];
      if (v === 0) { run++; continue; }
      while (run > 15) { put(ac.code[0xf0], ac.len[0xf0]); run -= 16; }
      const a = v < 0 ? -v : v, cat = 32 - Math.clz32(a), sym = (run << 4) | cat;
      put(ac.code[sym], ac.len[sym]);
      put(v < 0 ? v + (1 << cat) - 1 : v, cat);
      run = 0;
    }
    if (last < 63) put(ac.code[0], ac.len[0]);
    return zz[0];
  };

  /* Encode the next h rows (RGBA, W wide). Every strip but the last must be a multiple of 16 rows;
     the last is padded by repeating its bottom row. Returns the bytes written so far. */
  function strip(px, h) {
    if (rowsDone + h < H && h % 16) throw new Error("strip height");
    for (let my = 0; my < h; my += 16) {
      for (let mx = 0; mx < W; mx += 16) {
        room(4096);
        CB.fill(0); CR.fill(0);
        for (let yy = 0; yy < 16; yy++) {
          const sy = Math.min(my + yy, h - 1), row = sy * W, by = (yy >> 3) << 1, oy = (yy & 7) << 3, cy = (yy >> 1) << 3;
          for (let xx = 0; xx < 16; xx++) {
            const i = (row + Math.min(mx + xx, W - 1)) << 2;
            const r = px[i], g = px[i + 1], b = px[i + 2];
            Y[by + (xx >> 3)][oy + (xx & 7)] = 0.299 * r + 0.587 * g + 0.114 * b - 128;
            const c = cy + (xx >> 1);
            CB[c] += -0.0421840 * r - 0.0828160 * g + 0.125 * b; // a quarter of Cb: four pixels average into one
            CR[c] += 0.125 * r - 0.1046720 * g - 0.0203280 * b;
          }
        }
        pY = block(Y[0], L.fd, pY, dcL, acL);
        pY = block(Y[1], L.fd, pY, dcL, acL);
        pY = block(Y[2], L.fd, pY, dcL, acL);
        pY = block(Y[3], L.fd, pY, dcL, acL);
        pCb = block(CB, C.fd, pCb, dcC, acC);
        pCr = block(CR, C.fd, pCr, dcC, acC);
      }
    }
    rowsDone += h;
    const out = buf.slice(0, pos);
    pos = 0;
    return out;
  }
  function finish() {
    room(16);
    if (nbits > 0) put((1 << (8 - nbits)) - 1, 8 - nbits);
    word(0xffd9);
    const out = buf.slice(0, pos);
    pos = 0;
    return out;
  }
  return { strip, finish };
}

/* Noir, the same curve as the screen (grayscale, contrast 1.25, brightness .97), inside each rect. */
const NOIR = new Uint8ClampedArray(256);
for (let l = 0; l < 256; l++) NOIR[l] = Math.round((((l / 255 - 0.5) * 1.25 + 0.5) * 0.97) * 255);
function noir(px, W, rects) {
  for (const [x0, y0, x1, y1] of rects) {
    for (let y = y0; y < y1; y++) {
      for (let i = (y * W + x0) << 2, e = (y * W + x1) << 2; i < e; i += 4) {
        const v = NOIR[Math.round(0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2])];
        px[i] = px[i + 1] = px[i + 2] = v;
      }
    }
  }
}

if (typeof module !== "undefined") module.exports = { createEncoder, noir };
else {
  importScripts("/collage/develop.js?v=1");
  let enc = null, W = 0, dev = null;
  self.onmessage = (e) => {
    const m = e.data;
    try {
      if (m.type === "start") { W = m.W; dev = m.dev || null; enc = createEncoder(m.W, m.H, m.quality); }
      else if (m.type === "strip") {
        const px = new Uint8ClampedArray(m.buffer);
        // each photo's rectangle: its black and white table, then the grain (y is the strip's top row)
        if (dev && m.rects) for (const [x0, y0, x1, y1, i] of m.rects) self.Develop.process(px, W, x0, y0, x1, y1, m.y || 0, dev.luts[i], dev.grain);
        const out = enc.strip(px, m.h);
        self.postMessage({ type: "chunk", out }, [out.buffer]);
      } else if (m.type === "end") {
        const out = enc.finish();
        self.postMessage({ type: "end", out }, [out.buffer]);
      }
    } catch (err) {
      self.postMessage({ type: "error", message: String(err && err.message || err) });
    }
  };
}

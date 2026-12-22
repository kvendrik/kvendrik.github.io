// Loading: gzip containers written by tools/pack.py, images, and surfaces packed into texture arrays.
import * as THREE from 'three';
import { quality } from './renderer.js';
export const base = new URL('./assets/', import.meta.url).href;
const TY = {
  u1: Uint8Array,
  i1: Int8Array,
  u2: Uint16Array,
  i2: Int16Array,
  u4: Uint32Array,
  i4: Int32Array,
  f4: Float32Array,
  f2: Uint16Array,
};
// how much has arrived, in bytes. `least` is about what one setting needs, so that the bar does not run ahead before every file has said how long it is
export const progress = { got: 0, total: 0, on: null };
const came = (n) => {
  const least = quality.tex < 2048 ? 16e6 : 29e6;
  progress.got += n;
  progress.on?.(Math.min(1, progress.got / Math.max(progress.total, least)));
};
async function fetchBuf(url) {
  for (let i = 0; ; i++) {
    let got = 0,
      size = 0;
    try {
      const r = await fetch(url);
      if (!r.ok) throw Error(r.status + ' ' + url);
      size = +r.headers.get('content-length') || 0;
      progress.total += size;
      const parts = [],
        body = r.body.getReader();
      for (;;) {
        const { done, value } = await body.read();
        if (done) break;
        parts.push(value);
        got += value.length;
        came(value.length);
      }
      return await new Blob(parts).arrayBuffer();
    } catch (e) {
      came(-got);
      progress.total -= size;
      if (i > 2) throw e;
      await new Promise((f) => setTimeout(f, 600 * (i + 1)));
    }
  }
}
export async function bin(name) {
  let b = await fetchBuf(base + name + '.bin');
  const h = new Uint8Array(b, 0, 2);
  if (h[0] == 0x1f && h[1] == 0x8b)
    b = await new Response(
      new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')),
    ).arrayBuffer();
  const n = new DataView(b).getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))),
    src = new Uint8Array(b, 4 + n),
    out = { meta: head.meta };
  for (const [k, a] of Object.entries(head.arrays)) {
    const C = TY[a.t],
      bytes = C.BYTES_PER_ELEMENT,
      N = a.s[0],
      D = a.s.slice(1).reduce((x, y) => x * y, 1),
      dst = new Uint8Array(N * D * bytes);
    let p = a.o;
    for (let d = 0; d < D; d++)
      for (let y = 0; y < bytes; y++)
        for (let i = 0, q = d * bytes + y, s = D * bytes; i < N; i++, q += s) dst[q] = src[p++];
    const v = new C(dst.buffer);
    if (a.d) {
      const U = new (bytes == 1 ? Uint8Array : bytes == 2 ? Uint16Array : Uint32Array)(dst.buffer);
      for (let d = 0; d < D; d++) {
        let acc = 0;
        for (let i = 0, q = d; i < N; i++, q += D) {
          const z = U[q];
          acc = (acc + (z & 1 ? -((z + 1) / 2) : z / 2)) | 0;
          U[q] = acc;
        }
      }
    }
    v.shape = a.s;
    out[k] = v;
  }
  return out;
}
const bitmap = async (name, w, h) => {
  const b = await fetchBuf(base + name),
    t = name.endsWith('png') ? 'image/png' : name.endsWith('webp') ? 'image/webp' : 'image/jpeg';
  return createImageBitmap(new Blob([b], { type: t }), {
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
    ...(w ? { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' } : {}),
  });
};
// surfaces come in two sizes; the small one is for phones
const sized = (name) => (quality.tex < 2048 ? name.replace('.jpg', '_1k.jpg') : name);
export const tex = (name, o = {}) =>
  bitmap(o.sized ? sized(name) : name, o.w, o.h).then((im) => {
    const t = new THREE.Texture(im);
    t.flipY = false;
    t.premultiplyAlpha = false;
    t.wrapS = t.wrapT = o.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    if (o.wrapS) t.wrapS = THREE.RepeatWrapping;
    t.generateMipmaps = o.mips !== false;
    t.minFilter = o.mips === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
    t.anisotropy = o.aniso ?? 8;
    t.needsUpdate = true;
    return t;
  });
export async function texArray(names, size) {
  size = Math.min(size, quality.tex);
  const cv = new OffscreenCanvas(size, size),
    g = cv.getContext('2d', { willReadFrequently: true }),
    out = new Uint8Array(size * size * 4 * names.length);
  const ims = await Promise.all(names.map((n) => bitmap(sized(n))));
  ims.forEach((im, i) => {
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, 0, 0, size, size);
    out.set(g.getImageData(0, 0, size, size).data, i * size * size * 4);
    im.close();
  });
  const t = new THREE.DataArrayTexture(out, size, size, names.length);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  t.onUpdate = () => {
    t.image.data = null;
  };
  return t;
}
export function geo(attrs, index) {
  const g = new THREE.BufferGeometry();
  for (const [k, [a, n, norm]] of Object.entries(attrs))
    g.setAttribute(k, new THREE.BufferAttribute(a, n, !!norm));
  if (index) g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

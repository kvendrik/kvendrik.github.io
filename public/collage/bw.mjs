/* Black and white on screen, and the hooks the export uses. The maths is in develop.js.

   A developed photo is a <canvas class="dev"> right after the cell's <img>. It copies the img's
   inline style (size, position, the crop transform) the moment it changes, so every gesture that
   moves the img (pinch, pan, fling, catching a gliding photo) moves the canvas in the same frame, with
   the same CSS transitions. The img stays underneath, hidden: it's what gestures measure, the source
   the canvas is drawn from, and the original you see while holding the photo.
   The canvas is drawn at the size it's shown (times the zoom, never more than the photo has), so
   a slider drag only redraws what's on screen. Grain is a second canvas per cell that doesn't move
   with the photo (it's the print's, not the photo's), laid over with mix-blend-mode: overlay; the
   Grain slider only changes its opacity. */
import "./develop.js?v=1";

const D = globalThis.Develop;
export { D as Develop };

let S = null, save = () => {}, app = null;
const selected = () => S.photos.find((p) => p.id === S.selected) || null;
const lookOf = () => D.LOOKS[S.look] || D.LOOKS.noir;

function setEdit(p, change) {
  const e = { filter: null, light: 0, ...(p.edit || {}), ...change };
  const next = e.filter || e.light ? { filter: e.filter, light: e.light } : null;
  if (JSON.stringify(next) === JSON.stringify(p.edit || null)) return;
  p.edit = next;
  save(p);
}

/* The photo sliders read and write the selected photo through two keys on S, so the app's slider
   code works for them unchanged. */
export function install(state, opts) {
  S = state; save = opts.save; app = document.getElementById("app");
  Object.defineProperty(S, "pfilter", {
    get: () => D.FILTERS.indexOf(D.filterOf(S.look, selected()?.edit)),
    set: (v) => {
      const p = selected(), f = D.FILTERS[Math.round(v)];
      if (p && f) setEdit(p, { filter: f === (lookOf().filter || "none") ? null : f });
    },
  });
  Object.defineProperty(S, "plight", {
    get: () => selected()?.edit?.light || 0,
    set: (v) => { const p = selected(); if (p) setEdit(p, { light: Math.round(v) }); },
  });
}

/* What double-tapping a slider goes back to. */
export const resetValue = (key) => ({
  frame: 1, gutter: 0.65, contrast: 0, plight: 0,
  grain: lookOf().grain || 0,
  pfilter: D.FILTERS.indexOf(lookOf().filter || "none"),
})[key];

/* A new look starts from its own contrast and grain; photos that follow the look follow it. */
export function pickLook(v) {
  S.look = v;
  S.contrast = 0;
  S.grain = (D.LOOKS[v] || D.LOOKS.noir).grain || 0;
}
export const isBW = () => D.isBW(S.look);
export const validLook = (v) => Object.prototype.hasOwnProperty.call(D.LOOKS, v);
export const exportKeyPart = () => [S.look, S.contrast, S.grain, S.photos.map((p) => p.edit || null)];

/* ---------- export ---------- */
export const active = () => isBW() || S.photos.some((p) => D.needs(S.look, p.edit));
const tableFor = (p) => (D.needs(S.look, p.edit) ? D.lut(S.look, p.edit, S.contrast) : null);
/* Develop and grain one photo's rectangle of a canvas the size of the whole picture (W wide). */
export function paintRect(ctx, x0, y0, x1, y1, p, W) {
  const t = tableFor(p), g = D.grainOf(S.look, S.grain, W);
  const w = x1 - x0, h = y1 - y0;
  if ((!t && !(g.alpha > 0)) || w <= 0 || h <= 0) return;
  const d = ctx.getImageData(x0, y0, w, h);
  if (t) D.develop(d.data, d.data, w, 0, 0, w, h, t);
  if (g.alpha > 0) D.grain(d.data, w, 0, 0, w, h, x0, y0, g);
  ctx.putImageData(d, x0, y0);
}
/* What the strip worker needs: one table per photo (or null) and the grain. */
export const forWorker = (W) => ({ luts: S.photos.map(tableFor), grain: D.grainOf(S.look, S.grain, W) });

/* ---------- screen ---------- */
const queue = new Map(); // cell → "dev" | "grain" | "both"
let raf = 0, later = 0;
const MAX_PX = 4e6;

export function sync(stage, ar) {
  const live = stage.classList.contains("live") || app.classList.contains("hands");
  for (const el of stage.querySelectorAll(".cell[data-id]")) {
    const p = S.photos.find((q) => q.id === el.dataset.id);
    if (!p || el.classList.contains("gone")) continue;
    syncDev(el, p, live);
    syncGrain(el, stage, ar, live);
  }
  // sizes wait while a finger or a slider is still moving; look again once it stops
  clearTimeout(later);
  if (live) later = setTimeout(() => sync(stage, ar), 220);
  if (queue.size && !raf) raf = requestAnimationFrame(run);
}

function syncDev(el, p, live) {
  const img = el.querySelector("img");
  if (!img) return;
  let d = el._dev;
  if (!D.needs(S.look, p.edit)) { if (d) dropDev(el); return; }
  if (!d) {
    const cv = document.createElement("canvas");
    cv.className = "dev";
    cv.setAttribute("aria-hidden", "true");
    img.after(cv);
    cv.style.cssText = img.style.cssText;
    const mo = new MutationObserver(() => { cv.style.cssText = img.style.cssText; });
    mo.observe(img, { attributes: true, attributeFilter: ["style"] });
    d = el._dev = { cv, mo, w: 0, h: 0, t: null, src: "", pix: null, pixKey: "", out: null };
  }
  if (!img.naturalWidth || !img.complete) {
    if (!d.waiting) { d.waiting = true; img.addEventListener("load", () => { d.waiting = false; if (el._dev === d) { syncDev(el, p, false); kick(); } }, { once: true }); }
    return;
  }
  const t = D.lut(S.look, p.edit, S.contrast), src = img.getAttribute("src");
  let { w, h } = d;
  if (!w || !live) {
    const dpr = devicePixelRatio || 1, z = Math.min((p.crop && p.crop.z) || 1, 5);
    const nw = img.naturalWidth, nh = img.naturalHeight;
    let tw = Math.min(nw, Math.ceil((img.offsetWidth || 1) * dpr * z));
    if (tw * (nh / nw) * tw > MAX_PX) tw = Math.floor(Math.sqrt((MAX_PX * nw) / nh));
    tw = Math.max(1, tw);
    // only a real change resizes it, so a gutter drag doesn't redraw every photo every frame
    if (!w || tw > w * 1.08 || tw < w * 0.7 || src !== d.src) { w = tw; h = Math.max(1, Math.round((tw * nh) / nw)); }
  }
  if (t !== d.t || src !== d.src || w !== d.w || h !== d.h) {
    Object.assign(d, { t, src, w, h });
    want(el, "dev");
  }
}
function dropDev(el) {
  const d = el._dev;
  d.mo.disconnect();
  d.cv.width = d.cv.height = 0; // gives the memory back now (iOS counts canvas memory)
  d.cv.remove();
  el._dev = null;
  el.classList.remove("dev-on");
  queue.delete(el);
}

function syncGrain(el, stage, ar, live) {
  const g = D.grainOf(S.look, S.grain, 0);
  let gc = el._grain;
  if (!(g.alpha > 0) || !el.querySelector("img")) {
    if (gc) { gc.width = gc.height = 0; gc.remove(); el._grain = null; el.classList.remove("grained"); }
    return;
  }
  if (!gc) {
    gc = el._grain = document.createElement("canvas");
    gc.className = "grain";
    gc.setAttribute("aria-hidden", "true");
    el.appendChild(gc);
    el.classList.add("grained");
  }
  gc.style.opacity = String(g.alpha);
  const sw = stage.clientWidth || 1, dpr = devicePixelRatio || 1;
  const pct = (v) => parseFloat(v) / 100;
  const geo = {
    u: pct(el.style.left), v: pct(el.style.top) / ar, uw: pct(el.style.width), vh: pct(el.style.height) / ar,
    w: Math.max(1, Math.round(pct(el.style.width) * sw * dpr)), h: Math.max(1, Math.round((pct(el.style.height) / ar) * sw * dpr)),
    pxu: 1 / (sw * dpr), g,
  };
  const key = [geo.u, geo.v, geo.uw, geo.vh, geo.w, geo.h, geo.pxu, g.size, g.rough, g.seed].map((x) => +(+x).toFixed(6)).join();
  if (key === gc._key) return;
  if (live && gc._key) return; // stretch until it settles
  gc._key = key; gc._geo = geo;
  want(el, "grain");
}

function want(el, kind) {
  const was = queue.get(el);
  queue.set(el, was && was !== kind ? "both" : kind);
}
const kick = () => { if (queue.size && !raf) raf = requestAnimationFrame(run); };

/* Draw what changed, the selected photo first, within a frame's budget; the rest next frame. */
function run() {
  raf = 0;
  const t0 = performance.now();
  const cells = [...queue.keys()].sort((a, b) => b.classList.contains("selected") - a.classList.contains("selected"));
  for (const el of cells) {
    const kind = queue.get(el);
    queue.delete(el);
    if (!el.isConnected) continue;
    if ((kind === "dev" || kind === "both") && el._dev) paintDev(el);
    if ((kind === "grain" || kind === "both") && el._grain) paintGrain(el._grain);
    if (performance.now() - t0 > 12) break;
  }
  kick();
}

let scratch = null;
function paintDev(el) {
  const d = el._dev, img = el.querySelector("img");
  if (!img || !img.naturalWidth) return;
  const { w, h } = d, key = `${d.src}|${w}x${h}`;
  if (d.pixKey !== key) {
    scratch = scratch || document.createElement("canvas");
    scratch.width = w; scratch.height = h;
    const sx = scratch.getContext("2d", { willReadFrequently: true });
    sx.imageSmoothingQuality = "high";
    sx.drawImage(img, 0, 0, w, h);
    d.pix = sx.getImageData(0, 0, w, h).data;
    d.pixKey = key;
    scratch.width = scratch.height = 0;
  }
  if (!d.out || d.out.width !== w || d.out.height !== h) d.out = new ImageData(w, h);
  D.develop(d.pix, d.out.data, w, 0, 0, w, h, d.t);
  if (d.cv.width !== w || d.cv.height !== h) { d.cv.width = w; d.cv.height = h; }
  d.cv.getContext("2d").putImageData(d.out, 0, 0);
  el.classList.add("dev-on");
}

let rowBuf = new Uint8Array(0);
function paintGrain(gc) {
  const { u, v, uw, vh, w, h, pxu, g } = gc._geo;
  if (rowBuf.length < w) rowBuf = new Uint8Array(w);
  const out = new ImageData(w, h), px = out.data;
  for (let y = 0; y < h; y++) {
    D.grainRow(rowBuf, w, u, uw / w, v + ((y + 0.5) / h) * vh, g, pxu);
    for (let k = 0, i = y * w * 4; k < w; k++, i += 4) { px[i] = px[i + 1] = px[i + 2] = rowBuf[k]; px[i + 3] = 255; }
  }
  if (gc.width !== w || gc.height !== h) { gc.width = w; gc.height = h; }
  gc.getContext("2d").putImageData(out, 0, 0);
}

/* Holding the selected photo shows its original. */
export function compare(el, on) { el.classList.toggle("orig", on); }

/* Resizing the window or turning the phone: redraw at the new size once it settles. */
let rsz = 0;
export function watch(stage, ar) {
  new ResizeObserver(() => { clearTimeout(rsz); rsz = setTimeout(() => sync(stage, ar()), 180); }).observe(stage);
}

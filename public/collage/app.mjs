/* Collage: drop photos in, get an editorial collage that lays itself out.
   Everything runs in the browser. Photos are never uploaded; they're kept on this device (IndexedDB)
   so the collage survives Safari unloading the tab. */
import { buildLayout, place, stepCounts, addRow, removeRow } from "./layout.mjs?v=3";

const $ = (s) => document.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const COARSE = matchMedia("(pointer: coarse)").matches;
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SHEET = matchMedia("(max-width: 899px) and (orientation: portrait)"); // phones held upright: tab bar + sheet

const FORMATS = { "4:5": 4 / 5, "3:4": 3 / 4, "1:1": 1, "9:16": 9 / 16, "3:2": 3 / 2 };
const PAPERS = { black: "#000000", white: "#FFFFFF", cream: "#F3EDE1" };
const MAX_PHOTOS = 30;
const WORK_EDGE = 1400; // long edge of the on-screen copy; export goes back to the original

/* ---------- state ---------- */
const S = {
  photos: [], // { id, blob (original), small (working copy), url, turl, a, name, crop }
  mode: "strips", counts: null, variant: 0,
  format: "3:4", frame: 1, gutter: 0.65, paper: "black", look: "noir", size: 4320,
  selected: null,
  tab: null, // the open pane of the phone sheet; null = closed
};
let uid = 0;

/* Settings live in the URL so a look can be shared or bookmarked. Photos never do. */
function readURL() {
  let saved = "";
  try { saved = localStorage.getItem("collage.settings") || ""; } catch {}
  const q = new URLSearchParams(location.search || saved);
  const pick = (k, ok) => (q.has(k) && ok(q.get(k)) ? q.get(k) : null);
  const mode = pick("layout", (v) => ["auto", "strips", "mosaic"].includes(v));
  if (mode) S.mode = mode;
  const fmt = pick("format", (v) => FORMATS[v.replace("x", ":")]);
  if (fmt) S.format = fmt.replace("x", ":");
  const num = (k, lo, hi) => { const v = parseFloat(q.get(k)); return Number.isFinite(v) ? clamp(v, lo, hi) : null; };
  S.frame = num("frame", 0, 5) ?? S.frame;
  S.gutter = num("gutter", 0, 4) ?? S.gutter;
  const paper = pick("paper", (v) => PAPERS[v]); if (paper) S.paper = paper;
  const look = pick("look", (v) => ["original", "noir"].includes(v)); if (look) S.look = look;
  const size = pick("size", (v) => /^\d+$/.test(v)); if (size) S.size = [1080, 2160, 4320, 8640].reduce((a, b) => (Math.abs(b - size) < Math.abs(a - size) ? b : a));
  const rows = pick("rows", (v) => /^\d+(-\d+)*$/.test(v)); if (rows) S.counts = rows.split("-").map(Number);
  S.variant = Math.max(0, parseInt(q.get("v") || "0", 10) || 0);
}
let urlTimer = 0;
function writeURL() { clearTimeout(urlTimer); urlTimer = setTimeout(writeURLNow, 250); }
function writeURLNow() {
  clearTimeout(urlTimer);
  const q = new URLSearchParams();
  q.set("layout", S.mode);
  if (S.mode === "strips" && S.counts) q.set("rows", S.counts.join("-"));
  if (S.variant) q.set("v", S.variant);
  q.set("format", S.format.replace(":", "x"));
  q.set("frame", +S.frame.toFixed(2));
  q.set("gutter", +S.gutter.toFixed(2));
  q.set("paper", S.paper);
  q.set("look", S.look);
  q.set("size", S.size);
  const url = `${location.pathname}?${q}`;
  if (url !== location.pathname + location.search) try { history.replaceState(null, "", url); } catch {}
  try { localStorage.setItem("collage.settings", String(q)); } catch {}
}

/* ---------- haptics (from /investing): Vibration API on Android, a hidden switch on iOS 18+ ---------- */
const haptic = (() => {
  let last = 0;
  const tick = () => {
    if (typeof navigator.vibrate === "function") return void navigator.vibrate(6);
    const label = document.createElement("label"), input = document.createElement("input");
    label.setAttribute("aria-hidden", "true"); label.style.display = "none";
    input.type = "checkbox"; input.setAttribute("switch", "");
    label.appendChild(input); document.head.appendChild(label); label.click(); label.remove();
  };
  return (strong) => {
    if (!COARSE) return;
    const now = performance.now();
    if (now - last < 35) return;
    last = now;
    try {
      if (strong && typeof navigator.vibrate === "function") navigator.vibrate(14);
      else { tick(); if (strong) setTimeout(tick, 70); }
    } catch {}
  };
})();
// The switch trick clicks a label in <head>; ignore clicks that don't start inside <body>.
const inBody = (e) => e.target instanceof Node && document.body.contains(e.target);

let toastTimer;
function toast(msg, ms = 2600, action = null) {
  const t = $("#toast");
  t.textContent = msg;
  if (action) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "toast-act"; b.textContent = action.label;
    b.addEventListener("click", (e) => { if (!inBody(e)) return; t.classList.remove("on"); action.run(); });
    t.append(b);
  }
  t.classList.toggle("act", !!action);
  // on a phone it sits just above the bottom panel, never over the tab bar or the selection bar
  t.style.bottom = SHEET.matches ? `${Math.round(innerHeight - $("#panel").getBoundingClientRect().top + 12)}px` : "";
  t.classList.add("on");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), ms);
}

/* ---------- storage: photos stay on this device so a reload or an unloaded tab loses nothing ---------- */
const DB = (() => {
  let open = null;
  const db = () => open || (open = new Promise((res, rej) => {
    const r = indexedDB.open("collage", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("photos"); r.result.createObjectStore("meta"); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const run = async (store, mode, fn) => {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode), req = fn(t.objectStore(store));
      t.oncomplete = () => res(req && "result" in req ? req.result : undefined);
      t.onerror = t.onabort = () => rej(t.error);
    });
  };
  const safe = (p) => p.catch((err) => { console.warn("storage", err); return undefined; });
  return {
    put: (store, key, val) => safe(run(store, "readwrite", (s) => s.put(val, key))),
    get: (store, key) => safe(run(store, "readonly", (s) => s.get(key))),
    del: (store, key) => safe(run(store, "readwrite", (s) => s.delete(key))),
    clear: (store) => safe(run(store, "readwrite", (s) => s.clear())),
  };
})();
const record = (p) => ({ id: p.id, blob: p.blob, small: p.small, thumb: p.thumb, a: p.a, name: p.name, crop: p.crop || null });
let savedOrder = "";
function saveOrder() {
  const order = S.photos.map((p) => p.id).join(",");
  if (order === savedOrder) return;
  savedOrder = order;
  DB.put("meta", "order", order);
}
async function restore() {
  const order = await DB.get("meta", "order");
  if (!order) return;
  const ids = order.split(",").filter(Boolean);
  const recs = await Promise.all(ids.map((id) => DB.get("photos", id)));
  for (const r of recs) {
    if (!r || !r.small) continue;
    const url = URL.createObjectURL(r.small);
    S.photos.push({ ...r, url, turl: url });
    uid = Math.max(uid, parseInt(r.id.slice(1), 10) || 0);
  }
  savedOrder = order;
  if (S.photos.length && S.counts && S.counts.reduce((s, c) => s + c, 0) !== S.photos.length) S.counts = null;
}
const forget = (p) => {
  const { url, turl, hi } = p;
  if (hi) { p.hi = null; const i = sharp.indexOf(p); if (i >= 0) sharp.splice(i, 1); }
  setTimeout(() => { URL.revokeObjectURL(url); if (turl !== url) URL.revokeObjectURL(turl); if (hi) URL.revokeObjectURL(hi); }, 1000);
};

/* Zoomed in, the 1400px working copy goes soft, so a sharper copy is made from the original in the
   background and swapped in once it's decoded, like Photos. The last few stay; older ones go. */
const HI_EDGE = 3200, HI_KEEP = 4, sharp = [];
async function sharpen(p) {
  if (p.hi || p.hiBusy) return;
  p.hiBusy = true;
  try {
    const src = await decode(p.blob);
    const big = Math.max(dims(src).w, dims(src).h) > WORK_EDGE * 1.2;
    const blob = big ? await shrink(src, HI_EDGE, 0.9) : null;
    release(src);
    if (!blob || !S.photos.includes(p)) return;
    const url = URL.createObjectURL(blob), im = new Image();
    im.src = url;
    await im.decode().catch(() => {});
    if (!S.photos.includes(p)) { URL.revokeObjectURL(url); return; }
    p.hi = url;
    sharp.push(p);
    while (sharp.length > HI_KEEP) { const q = sharp.shift(); const u = q.hi; q.hi = null; setTimeout(() => URL.revokeObjectURL(u), 1000); }
    render();
  } catch {} finally { p.hiBusy = false; }
}
const wantsSharp = (p) => p.crop && p.crop.z > 1.4;

/* ---------- layout ---------- */
const SAMPLE = [0.85, 0.5, 0.83, 0.83, 1.5, 1.5, 1, 1.1]; // the empty stage previews the layout with these
let cache = { key: "", res: null };
const aspects = () => (S.photos.length ? S.photos.map((p) => p.a) : SAMPLE);
const ratio = () => FORMATS[S.format];

/* The tree is picked once per set of photos and settings; frame and gutter only re-place it. */
function solve() {
  const A = aspects(), ar = ratio();
  const key = JSON.stringify([A.map((a) => a.toFixed(3)), ar, S.mode, S.variant, S.mode === "strips" ? S.counts : 0]);
  if (cache.key !== key) cache = { key, res: buildLayout(A, { W: 1000, H: 1000 / ar, frame: S.frame / 100, gutter: S.gutter / 100, mode: S.mode, counts: S.counts, variant: S.variant }) };
  return cache.res;
}
function cellsAt(W, H) {
  const res = solve(), f = (S.frame / 100) * W, g = (S.gutter / 100) * W;
  if (!res.tree) return [];
  return place(res.tree, { x: f, y: f, w: W - 2 * f, h: H - 2 * f }, g, aspects());
}

/* ---------- render ---------- */
const stage = $("#stage"), wrap = $("#stageWrap"), body = $("#sheetBody"), app = $("#app");

function morph() { stage.classList.add("morph"); clearTimeout(stage._morph); stage._morph = setTimeout(() => stage.classList.remove("morph"), 480); }
function fitStage() {
  const cs = getComputedStyle(wrap);
  const cw = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const ch = wrap.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const ar = ratio();
  const w = Math.max(40, Math.min(cw, ch * ar));
  stage.style.width = `${Math.floor(w)}px`;
  stage.style.height = `${Math.floor(w / ar)}px`;
}

function render() {
  const empty = S.photos.length === 0;
  if (S.selected && !S.photos.some((p) => p.id === S.selected)) S.selected = null;
  if (empty) S.tab = null;
  // the first photos bring the controls in; the collage eases to its new size instead of jumping
  if (app.classList.contains("is-empty") !== empty && !document.body.classList.contains("booting") && !REDUCED) morph();
  app.classList.toggle("is-empty", empty);
  app.classList.toggle("editing", !!S.selected);
  stage.classList.toggle("is-empty", empty);
  stage.classList.toggle("noir", S.look === "noir");
  stage.classList.toggle("light", S.paper !== "black");
  stage.classList.toggle("has-sel", !!S.selected);
  stage.style.backgroundColor = PAPERS[S.paper];
  fitStage();

  const W = 1000, H = 1000 / ratio();
  const cells = cellsAt(W, H);
  const keep = new Set();
  for (const c of cells) {
    const p = S.photos[c.i];
    const id = p ? p.id : `s${c.i}`;
    keep.add(id);
    let el = stage.querySelector(`.cell[data-id="${id}"]`);
    if (!el) {
      el = document.createElement("div");
      el.className = "cell";
      el.dataset.id = id;
      if (p) {
        const img = new Image();
        img.alt = "";
        img.draggable = false;
        img.decoding = "async";
        img.src = p.hi || p.url;
        el.appendChild(img);
        if (!REDUCED) { el.classList.add("new"); el.addEventListener("animationend", () => el.classList.remove("new"), { once: true }); }
      } else {
        el.classList.add("skeleton");
        el.innerHTML = `<span>${String(c.i + 1).padStart(2, "0")}</span>`;
      }
      stage.appendChild(el);
    }
    el.style.left = `${(c.x / W) * 100}%`;
    el.style.top = `${(c.y / H) * 100}%`;
    el.style.width = `${(c.w / W) * 100}%`;
    el.style.height = `${(c.h / H) * 100}%`;
    el.classList.toggle("selected", !!p && p.id === S.selected);
    if (p) {
      el.setAttribute("aria-label", `Photo ${c.i + 1}`);
      placePhoto(el, c.w / c.h);
      if (!el.classList.contains("zooming")) { const t = cropT(p.crop, p.a, c.w / c.h); setT(el, t.z, t.tx, t.ty); }
      const img = el.querySelector("img"), want = p.hi || p.url;
      if (img && img.getAttribute("src") !== want) img.src = want; // already decoded, so it swaps without a blink
    }
  }
  for (const el of $$(".cell", stage)) {
    if (keep.has(el.dataset.id) || el.classList.contains("gone")) continue;
    if (REDUCED || el.classList.contains("skeleton")) { el.remove(); continue; }
    el.classList.add("gone");
    setTimeout(() => el.remove(), 220);
  }

  renderControls();
  syncSheet();
  writeURL();
  saveOrder();
}

function renderControls() {
  const n = S.photos.length, res = solve();
  $("#exportBtn").disabled = n === 0;
  if (!busy) {
    const now = new Date();
    $("#issue").innerHTML = `<span class="date">${now.toLocaleString("en", { month: "short" })} ${now.getFullYear()} · </span>` +
      (n ? `${n} photo${n === 1 ? "" : "s"} · ` : "") + S.format;
  }
  setSeg($("#modeSeg"), S.mode);
  setSeg($("#formatSeg"), S.format);
  setSeg($("#colorSeg"), S.paper);
  setSeg($("#lookSeg"), S.look);
  setSeg($("#sizeSeg"), String(S.size));

  $("#shuffleBtn").hidden = (res.options || 1) < 2; // nothing to shuffle, no button

  const rf = $("#rowsField");
  rf.hidden = S.mode !== "strips" || n < 2;
  if (!rf.hidden) renderRows(res.counts || [n]);

  const i = S.photos.findIndex((p) => p.id === S.selected);
  const bar = $("#selbar"), wasHidden = bar.hidden;
  bar.hidden = i < 0;
  if (i >= 0) {
    $("#fitBtn").hidden = isFit(S.photos[i].crop); // only once the photo is zoomed or moved
    if (wasHidden && !REDUCED) { bar.classList.remove("enter"); void bar.offsetWidth; bar.classList.add("enter"); }
  }
  $("#tabs").hidden = SHEET.matches && i >= 0; // on a phone the selection bar takes the tab bar's place
  setSeg($("#tabs"), S.tab);
  syncSliders();
}

function renderRows(counts) {
  const box = $("#rows");
  const html = counts.map((c, j) => `
    <span class="step" role="group" aria-label="Row ${j + 1}">
      <button type="button" data-row="${j}" data-d="-1" aria-label="One fewer in row ${j + 1}" ${c <= 1 ? "disabled" : ""}>−</button>
      <output>${c}</output>
      <button type="button" data-row="${j}" data-d="1" aria-label="One more in row ${j + 1}" ${counts.length < 2 || c >= 6 ? "disabled" : ""}>+</button>
    </span>`).join("") +
    "";
  if (box.dataset.html !== html) { box.innerHTML = html; box.dataset.html = html; }
  $("#addRowBtn").disabled = Math.max(...counts) < 2;
  $("#lessRowBtn").disabled = counts.length < 2;
}

/* ---------- the phone sheet: one pane at a time, opened by height so the collage resizes with it ---------- */
let shown = null;
function syncSheet() {
  const panes = $$(".pane", body);
  if (!SHEET.matches) {
    body.style.height = "";
    for (const p of panes) p.classList.remove("on", "enter");
    shown = null;
    return;
  }
  const tab = S.selected ? null : S.tab;
  if (tab) {
    let pane = null;
    for (const p of panes) { const on = p.dataset.pane === tab; p.classList.toggle("on", on); if (on) pane = p; }
    if (shown !== tab && !REDUCED) { pane.classList.remove("enter"); void pane.offsetWidth; pane.classList.add("enter"); }
    for (const s of $$(".seg", pane)) setSeg(s, s.querySelector("button[aria-pressed='true']")?.dataset.v ?? null); // controls drawn while hidden
    // the collage keeps most of the screen; a taller pane scrolls inside the sheet
    const cap = Math.round(innerHeight * 0.4), h = pane.offsetHeight;
    body.classList.toggle("capped", h > cap);
    body.style.height = `${Math.min(h, cap)}px`;
  } else {
    body.style.height = "0px"; // the last pane stays drawn while it closes; transitionend hides it
  }
  shown = tab;
}
body.addEventListener("transitionend", (e) => {
  if (e.target === body && e.propertyName === "height" && !shown) for (const p of $$(".pane", body)) p.classList.remove("on", "enter");
});

/* ---------- segmented controls: a thumb glides to the chosen option ---------- */
function setSeg(seg, value) {
  let thumb = seg.querySelector(".seg-thumb");
  const first = !thumb;
  if (first) {
    thumb = document.createElement("span");
    thumb.className = "seg-thumb instant";
    thumb.setAttribute("aria-hidden", "true");
    seg.prepend(thumb);
  }
  let on = null;
  for (const b of $$("button", seg)) {
    const yes = b.dataset.v === value;
    b.setAttribute("aria-pressed", String(yes));
    if (yes) on = b;
  }
  thumb.classList.toggle("off", !on);
  if (!on) return;
  if (!seg.offsetParent) { seg.dataset.pending = "1"; return; }
  if (seg.dataset.pending) { thumb.classList.add("instant"); delete seg.dataset.pending; }
  thumb.style.width = `${on.offsetWidth}px`;
  thumb.style.transform = `translateX(${on.offsetLeft}px)`;
  if (thumb.classList.contains("instant")) requestAnimationFrame(() => requestAnimationFrame(() => thumb.classList.remove("instant")));
}
const refreshSegs = () => { for (const s of $$(".seg")) setSeg(s, s.querySelector("button[aria-pressed='true']")?.dataset.v ?? null); };
function bindSeg(seg, onPick) {
  seg.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-v]");
    if (!b || !inBody(e) || b.getAttribute("aria-pressed") === "true") return;
    haptic();
    onPick(b.dataset.v);
  });
}

/* ---------- sliders (the /investing slider: drag anywhere, dead zone, stretch at the ends).
   With a mouse a tap opens the number for typing; on a phone it doesn't, so the keyboard never
   covers the controls. ---------- */
const SLIDERS = [];
function bindSliders() {
  for (const el of $$(".slider")) {
    const key = el.dataset.key, min = +el.dataset.min, max = +el.dataset.max, step = +el.dataset.step;
    const input = el.querySelector("input"), fill = el.querySelector(".slider-fill"), grip = el.querySelector(".slider-grip");
    if (COARSE) { input.readOnly = true; input.tabIndex = -1; }
    const fmt = (v) => (step < 0.1 ? v.toFixed(2) : v.toFixed(1));
    const snap = (v) => clamp(Math.round(v / step) * step, min, max);
    let x = 0, id = null, x0 = 0, s0 = 0, w = 1, dragging = false, dragged = false, bucket = null, edge = null;
    const paint = () => {
      fill.style.clipPath = `inset(0 ${((1 - x) * 100).toFixed(2)}% 0 0)`;
      grip.style.transform = `translateX(${(x * w).toFixed(1)}px)`;
    };
    const sync = () => {
      w = el.clientWidth || w;
      x = (S[key] - min) / (max - min);
      if (document.activeElement !== input) input.value = fmt(S[key]);
      paint();
    };
    SLIDERS.push(sync);
    const set = (v) => { v = snap(v); if (v === S[key]) return; S[key] = v; render(); };
    el.addEventListener("pointerdown", (e) => {
      if (id !== null || e.button > 0) return;
      id = e.pointerId; x0 = e.clientX; s0 = x; w = el.clientWidth; dragging = false;
      el.classList.add("pressed");
    });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      if (!dragging) {
        if (Math.abs(e.clientX - x0) < 4) return;
        dragging = true; x0 = e.clientX; // count from here, so the dead zone doesn't make the value jump
        try { el.setPointerCapture(id); } catch {}
        el.classList.remove("pressed"); el.classList.add("dragging");
        stage.classList.add("live");
        if (document.activeElement === input) input.blur();
        bucket = null; edge = null;
      }
      const raw = s0 + (e.clientX - x0) / w;
      const nx = clamp(raw, 0, 1);
      const over = raw - nx, stretch = 0.05 * (1 - Math.exp(-Math.abs(over) * 5));
      el.style.transformOrigin = over < 0 ? "right center" : "left center";
      el.style.transform = `translate(2px,2px) scaleX(${(1 + stretch).toFixed(4)})`;
      const v = snap(min + nx * (max - min));
      const bk = Math.round(v / (step * (step < 0.1 ? 5 : 2))), atEdge = nx === 0 ? 0 : nx === 1 ? 1 : null;
      if (atEdge !== null && atEdge !== edge) haptic(true);
      else if (bucket !== null && bk !== bucket) haptic();
      bucket = bk; edge = atEdge;
      x = nx; input.value = fmt(v); paint();
      if (v !== S[key]) { S[key] = v; render(); }
    });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      el.classList.remove("pressed", "dragging");
      stage.classList.remove("live");
      el.style.transform = "";
      dragged = dragging; dragging = false;
      sync();
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("click", () => {
      if (dragged) { dragged = false; return; }
      if (COARSE) return;
      input.focus(); input.select();
    });
    el.addEventListener("touchmove", (e) => { if (dragging) e.preventDefault(); }, { passive: false });
    input.addEventListener("input", () => { const v = parseFloat(input.value.replace(",", ".")); if (Number.isFinite(v)) set(v); });
    input.addEventListener("keydown", (e) => {
      const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
      if (e.key === "Enter") { input.blur(); return; }
      if (!d) return;
      e.preventDefault(); set(S[key] + d * step); input.value = fmt(S[key]);
    });
    input.addEventListener("blur", () => { input.value = fmt(S[key]); sync(); });
  }
}
function syncSliders() { for (const f of SLIDERS) f(); }

/* ---------- getting photos in ---------- */
let heicLib = null;
function loadHeic() {
  if (heicLib) return heicLib;
  heicLib = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js";
    s.onload = () => res(window.heic2any);
    s.onerror = () => { heicLib = null; rej(new Error("heic")); };
    document.head.appendChild(s);
  });
  return heicLib;
}
const isHeic = (f) => /hei[cf]$/i.test(f.type) || /\.hei[cf]$/i.test(f.name || "");
const isImage = (f) => (f.type && f.type.startsWith("image/")) || isHeic(f);

async function decode(blob) {
  try { return await createImageBitmap(blob, { imageOrientation: "from-image" }); }
  catch {
    // Older engines: go through an <img>, which applies EXIF rotation itself.
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
  }
}
const dims = (src) => ({ w: src.naturalWidth || src.width, h: src.naturalHeight || src.height });
const release = (src) => { if (src && typeof src.close === "function") src.close(); };
function shrink(src, edge, q) {
  const { w, h } = dims(src);
  const k = Math.min(1, edge / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob((b) => { c.width = c.height = 0; r(b); }, "image/jpeg", q));
}

async function prepare(file) {
  let blob = file, src;
  try { src = await decode(blob); }
  catch {
    if (!isHeic(file)) throw new Error("unreadable");
    const heic2any = await loadHeic(); // only browsers that can't read HEIC themselves get here
    blob = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.95 });
    if (Array.isArray(blob)) blob = blob[0];
    src = await decode(blob);
  }
  const { w, h } = dims(src);
  const small = await shrink(src, WORK_EDGE, 0.86);
  release(src);
  const url = URL.createObjectURL(small);
  const p = { id: `p${++uid}`, blob, small, thumb: null, a: w / h, name: file.name || "", url, turl: url };
  DB.put("photos", p.id, record(p));
  return p;
}

let busy = 0;
function progress(done, total) {
  const bar = $("#progress");
  if (total) { bar.classList.add("on"); bar.style.transform = `scaleX(${done / total})`; if (busy) $("#issue").textContent = `Adding ${done} of ${total}`; }
  else { bar.classList.remove("on"); setTimeout(() => { if (!busy) bar.style.transform = "scaleX(0)"; }, 300); }
}
async function addFiles(list) {
  const files = Array.from(list).filter(isImage);
  if (!files.length) { if (list.length) toast("Those aren't photos"); return; }
  const room = MAX_PHOTOS - S.photos.length;
  if (room <= 0) { toast(`${MAX_PHOTOS} photos is the most`); return; }
  if (files.length > room) toast(`Added the first ${room}. ${MAX_PHOTOS} is the most.`);
  const todo = files.slice(0, room);
  busy++;
  const out = new Array(todo.length);
  let done = 0, failed = 0, next = 0;
  progress(0, todo.length);
  const worker = async () => {
    while (next < todo.length) {
      const j = next++;
      try { out[j] = await prepare(todo[j]); } catch { failed++; }
      progress(++done, todo.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(COARSE ? 2 : 3, todo.length) }, worker));
  busy--;
  progress(0, 0);
  const added = out.filter(Boolean);
  if (failed) toast(`${failed} photo${failed === 1 ? "" : "s"} couldn't be read`);
  if (added.length) {
    S.photos.push(...added);
    resetStructure();
    haptic();
    if (S.photos.length > 1) once("collage.hint.swap", COARSE ? "Tap a photo to edit it. Drag one onto another to swap." : "Click a photo to edit it. Drag one onto another to swap.");
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  render();
}

async function replacePhoto(id, file) {
  if (!file || !isImage(file)) return;
  busy++;
  progress(0, 1);
  let p;
  try { p = await prepare(file); } catch { toast("That photo couldn't be read"); }
  busy--;
  progress(0, 0);
  const i = S.photos.findIndex((q) => q.id === id);
  if (!p || i < 0) { render(); return; }
  const [old] = S.photos.splice(i, 1, p);
  forget(old);
  DB.del("photos", old.id);
  S.selected = p.id;
  S.variant = 0; // a new shape may want a different layout
  haptic();
  render();
}

function resetStructure() {
  // a new set of photos gets a fresh layout; hand-set rows only survive if they still add up
  const n = S.photos.length;
  if (S.counts && S.counts.reduce((s, c) => s + c, 0) !== n) S.counts = null;
  S.variant = 0;
}

async function filesFromDrop(dt) {
  const items = Array.from(dt.items || []);
  const entries = items.map((it) => (it.webkitGetAsEntry ? it.webkitGetAsEntry() : null)).filter(Boolean);
  if (!entries.length || !entries.some((e) => e.isDirectory)) return Array.from(dt.files || []);
  const out = [];
  const walk = async (entry) => {
    if (entry.isFile) { out.push(await new Promise((res, rej) => entry.file(res, rej))); return; }
    const reader = entry.createReader();
    let batch;
    do {
      batch = await new Promise((res, rej) => reader.readEntries(res, rej));
      for (const e of batch) await walk(e);
    } while (batch.length);
  };
  for (const e of entries) await walk(e);
  return out.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}

function removePhoto(id) {
  const i = S.photos.findIndex((p) => p.id === id);
  if (i < 0) return;
  const was = { i, counts: S.counts, variant: S.variant };
  const [p] = S.photos.splice(i, 1);
  forget(p);
  DB.del("photos", p.id);
  if (S.selected === id) S.selected = null;
  resetStructure();
  haptic(true);
  render();
  toast("Photo removed", 4500, { label: "Undo", run: () => {
    if (S.photos.some((q) => q.id === p.id) || S.photos.length >= MAX_PHOTOS) return;
    p.url = p.turl = URL.createObjectURL(p.small);
    S.photos.splice(Math.min(was.i, S.photos.length), 0, p);
    S.counts = was.counts;
    resetStructure(); // drops the rows if photos came or went since
    S.variant = was.variant;
    DB.put("photos", p.id, record(p));
    haptic();
    render();
  } });
}

async function startOver() {
  if (!S.photos.length) return;
  if (!(await ask())) return;
  for (const p of S.photos) forget(p);
  S.photos = [];
  S.selected = null; S.counts = null; S.variant = 0; S.tab = null;
  DB.clear("photos"); DB.clear("meta"); savedOrder = "";
  render();
}

function select(id) {
  S.selected = S.selected === id ? null : id;
  if (S.selected) hint();
  haptic();
  render();
}

/* ---------- crop: zoom and position of a photo inside its cell ----------
   Stored per photo as { z, fx, fy }: zoom (1 = just covers the cell) and the point of the photo
   (0–1 across and down) that sits in the middle of the cell. Because it's a point on the photo, not
   an offset in the cell, the same subject stays in view when the layout or the cell's shape changes.
   On screen it becomes translate(tx, ty) scale(z) on top of object-fit: cover, with tx and ty in
   fractions of the cell; the export runs the same math. */
const MAX_ZOOM = 5;
const TAP_ZOOM = 2.5; // a double tap zooms this far
const FLING = 250; // a flick carries the photo on for this many ms of its speed, then eases to a stop
const coverDims = (a, ca) => [Math.max(1, a / ca), Math.max(1, ca / a)]; // the covering photo, in cell widths and heights
function cropT(crop, a, ca) {
  const z = crop ? crop.z : 1, [wc, hc] = coverDims(a, ca);
  const mx = (z * wc - 1) / 2, my = (z * hc - 1) / 2;
  const tx = clamp((0.5 - (crop ? crop.fx : 0.5)) * z * wc, -mx, mx);
  const ty = clamp((0.5 - (crop ? crop.fy : 0.5)) * z * hc, -my, my);
  return { z, tx, ty, wc, hc };
}
const tCrop = (z, tx, ty, wc, hc) => ({ z, fx: 0.5 - tx / (z * wc), fy: 0.5 - ty / (z * hc) });
const isFit = (crop) => !crop || (Math.abs(crop.z - 1) < 0.005 && Math.abs(crop.fx - 0.5) < 0.002 && Math.abs(crop.fy - 0.5) < 0.002);
/* The whole photo sits behind its cell, at its covering size (wc by hc cells) and centred; the cell
   crops it. Moving it shows another part of the photo, never paper. (object-fit: cover would crop the
   photo to the cell first, and then moving it would only slide that crop around.) tx and ty are in
   cells; translate() takes percentages of the photo's own box, hence the division. */
function placePhoto(el, ca) {
  const p = S.photos.find((q) => q.id === el.dataset.id), img = el.querySelector("img");
  if (!p || !img) return;
  const [wc, hc] = coverDims(p.a, ca);
  if (el._wc === wc && el._hc === hc) return;
  el._wc = wc; el._hc = hc;
  img.style.width = `${(wc * 100).toFixed(4)}%`;
  img.style.height = `${(hc * 100).toFixed(4)}%`;
  img.style.left = `${((1 - wc) * 50).toFixed(4)}%`;
  img.style.top = `${((1 - hc) * 50).toFixed(4)}%`;
}
const setT = (el, z, tx, ty) => {
  const wc = el._wc || 1, hc = el._hc || 1;
  el.querySelector("img").style.transform = `translate(${((tx / wc) * 100).toFixed(3)}%, ${((ty / hc) * 100).toFixed(3)}%) scale(${z.toFixed(4)})`;
};
function saveCrop(p) { DB.put("photos", p.id, record(p)); }
/* Where the picture is on screen right now, mid-animation included, so a finger can catch it. */
function shownT(el) {
  const img = el.querySelector("img");
  const m = /matrix\(([^)]+)\)/.exec(getComputedStyle(img).transform || "");
  if (!m || !img.offsetWidth) return null;
  const [a, , , , e, f] = m[1].split(",").map(parseFloat);
  return { z: a, tx: e / el.offsetWidth, ty: f / el.offsetHeight }; // translate in px, over the cell's size
}

/* Past the limits a gesture keeps moving at a third of the speed, then springs back on release. */
const soft = (v, lo, hi) => (v < lo ? lo - (lo - v) * 0.33 : v > hi ? hi + (v - hi) * 0.33 : v);

/* A live crop gesture on one cell: pinch, one-finger pan, double tap, wheel or a Safari trackpad pinch. */
function cropSession(el) {
  const p = S.photos.find((q) => q.id === el.dataset.id);
  const r0 = el.getBoundingClientRect();
  const t = cropT(p.crop, p.a, r0.width / r0.height);
  const now = shownT(el) || t;
  let z = now.z, tx = now.tx, ty = now.ty, edge = false;
  clearTimeout(el._fling);
  el.classList.remove("fling");
  el.classList.add("zooming");
  setT(el, z, tx, ty); // hold it where it is
  const limits = (zz) => [(Math.max(zz, 1) * t.wc - 1) / 2, (Math.max(zz, 1) * t.hc - 1) / 2];
  // a screen point, in cell fractions from the centre; the cell is measured each time because the
  // collage can still be resizing (the sheet closes when a photo gets selected)
  const at = (x, y) => { const r = el.getBoundingClientRect(); return [(x - r.left) / r.width - 0.5, (y - r.top) / r.height - 0.5]; };
  return {
    p, el, at,
    get z() { return z; }, get tx() { return tx; }, get ty() { return ty; },
    apply(nz, ntx, nty) {
      const hit = nz < 1 || nz > MAX_ZOOM;
      if (hit && !edge) haptic();
      edge = hit;
      z = soft(nz, 1, MAX_ZOOM);
      const [mx, my] = limits(z);
      tx = soft(ntx, -mx, mx); ty = soft(nty, -my, my);
      setT(el, z, tx, ty);
    },
    /* settle inside the limits, animate there, keep it. o can set the end point, or carry a flick (vx, vy per ms). */
    commit(o = {}) {
      const fz = clamp(o.z ?? z, 1, MAX_ZOOM), [mx, my] = limits(fz);
      let ftx = o.tx ?? tx, fty = o.ty ?? ty;
      const fling = o.vx !== undefined && Math.abs(ftx) <= mx + 1e-6 && Math.abs(fty) <= my + 1e-6 && Math.hypot(o.vx * r0.width, o.vy * r0.height) > 0.25;
      if (fling) { ftx += o.vx * FLING; fty += o.vy * FLING; }
      el.classList.remove("zooming");
      el.classList.toggle("fling", fling);
      if (fling) el._fling = setTimeout(() => el.classList.remove("fling"), 800);
      p.crop = tCrop(fz, clamp(ftx, -mx, mx), clamp(fty, -my, my), t.wc, t.hc);
      if (isFit(p.crop)) p.crop = null;
      saveCrop(p);
      render();
      if (wantsSharp(p)) sharpen(p);
    },
  };
}

/* ---------- gestures on photos ----------
   Collage, one finger or the mouse: tap selects, double tap zooms in (or back out). Drag an unselected
   photo onto another to swap them; drag the selected photo to move it inside its frame, and flick it to
   let it glide. Two fingers anywhere on the collage pinch-zoom the photo between them (and select it).
   With a mouse or trackpad: scroll or pinch over a photo to zoom it.
   Photos strip: swipe scrolls, hold 260ms then drag to swap. */
function bindGestures() {
  const hands = (on) => app.classList.toggle("hands", on);
  let st = null; // one pointer: { mode: "pending" | "drag" | "pan", ... }
  let pz = null; // pinch: { ids: [a, b], pts: Map, s: cropSession, d0, u0, z0, tx0, ty0 }
  let lastTap = null; // { id, t, x, y, timer } for telling a double tap from a tap
  const fingers = new Map(); // touches down on the collage
  const cellAt = (x, y) => document.elementFromPoint(x, y)?.closest(".cell[data-id]:not(.skeleton)") || null;
  const findTarget = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest(".cell[data-id]:not(.skeleton), .thumb[data-id]");
    return el && el.dataset.id !== st.id ? el : null;
  };
  const marked = () => $$(".cell.target, .thumb.target");
  // on touch the picture rides above the finger, and the drop point is where the picture is
  const moveGhost = (x, y) => { st.ghost.style.transform = `translate(${x - 46}px, ${y - 46 - st.lift}px) rotate(-2deg)`; };
  const unpress = () => st && st.el.classList.remove("pressing", "holding");

  const startDrag = () => {
    st.mode = "drag";
    hands(true);
    clearTimeout(st.timer);
    unpress();
    try { st.el.setPointerCapture(st.pid); } catch {}
    const p = S.photos.find((q) => q.id === st.id);
    const g = document.createElement("div");
    g.className = `ghost${S.look === "noir" ? " noir" : ""}`;
    g.innerHTML = `<img alt="" src="${p.turl}">`;
    document.body.appendChild(g);
    st.ghost = g;
    st.lift = st.touch ? 64 : 0;
    for (const el of $$(`[data-id="${st.id}"]`)) el.classList.add("lifted");
    moveGhost(st.x, st.y);
    haptic();
  };
  const cancelDrag = () => {
    if (!st || st.mode !== "drag") return;
    st.ghost.remove();
    for (const el of $$(".lifted")) el.classList.remove("lifted");
    for (const el of marked()) el.classList.remove("target");
  };
  const endDrag = (drop) => {
    const t = drop ? findTarget(st.x, st.y - st.lift) : null;
    cancelDrag();
    if (t) {
      const a = S.photos.findIndex((p) => p.id === st.id), b = S.photos.findIndex((p) => p.id === t.dataset.id);
      [S.photos[a], S.photos[b]] = [S.photos[b], S.photos[a]];
      haptic(true);
      render();
    }
  };

  // one finger on the selected photo moves it in its frame; the last few moves give the flick speed
  const startPan = (x, y) => {
    st.mode = "pan";
    hands(true);
    unpress();
    try { st.el.setPointerCapture(st.pid); } catch {}
    st.s = cropSession(st.el);
    st.px = x; st.py = y; st.rx = st.s.tx; st.ry = st.s.ty;
    st.trail = [{ t: performance.now(), x: st.rx, y: st.ry }];
  };
  const movePan = () => {
    const r = st.el.getBoundingClientRect();
    st.rx += (st.x - st.px) / r.width; st.ry += (st.y - st.py) / r.height;
    st.px = st.x; st.py = st.y;
    st.s.apply(st.s.z, st.rx, st.ry);
    st.trail.push({ t: performance.now(), x: st.rx, y: st.ry });
    if (st.trail.length > 6) st.trail.shift();
  };
  const endPan = (s) => {
    const now = performance.now(), last = s.trail[s.trail.length - 1];
    const first = s.trail.find((q) => now - q.t < 100) || last;
    const dt = last.t - first.t;
    // a finger that stopped before lifting doesn't flick
    const v = dt > 0 && now - last.t < 60 ? { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt } : {};
    s.s.commit(v);
  };

  const startPinch = (el) => {
    if (st) {
      cancelDrag(); clearTimeout(st.timer); unpress();
      if (st.mode === "pan") st.s.commit();
      st = null;
    }
    const ids = [...fingers.keys()].slice(-2);
    const pts = new Map(ids.map((id) => [id, { ...fingers.get(id) }]));
    if (S.selected !== el.dataset.id) { S.selected = el.dataset.id; render(); }
    const s = cropSession(el);
    const [a, b] = [...pts.values()];
    pz = { ids, pts, s, d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, u0: s.at((a.x + b.x) / 2, (a.y + b.y) / 2), z0: s.z, tx0: s.tx, ty0: s.ty };
    lastTap = null;
    hands(true);
    haptic();
  };
  const movePinch = () => {
    const [a, b] = [...pz.pts.values()], s = pz.s;
    const d = Math.hypot(a.x - b.x, a.y - b.y), u = s.at((a.x + b.x) / 2, (a.y + b.y) / 2);
    const z = pz.z0 * (d / pz.d0);
    // the photo point that was under the fingers stays under them
    const qx = (pz.u0[0] - pz.tx0) / pz.z0, qy = (pz.u0[1] - pz.ty0) / pz.z0;
    const vz = soft(z, 1, MAX_ZOOM);
    s.apply(z, u[0] - vz * qx, u[1] - vz * qy);
  };
  const endPinch = (liftedId) => {
    const rest = pz.ids.find((i) => i !== liftedId);
    const s = pz.s, at = pz.pts.get(rest);
    s.commit();
    pz = null;
    // the finger that's still down carries on moving the photo
    if (at && fingers.has(rest) && S.selected === s.el.dataset.id) {
      st = { id: s.el.dataset.id, el: s.el, pid: rest, x0: at.x, y0: at.y, x: at.x, y: at.y, touch: true, thumb: false, lift: 0, mode: "pending" };
      startPan(at.x, at.y);
    }
  };

  /* Double tap: zoom in around the tapped point, or back out to fit. */
  const doubleTap = (el, x, y) => {
    if (S.selected !== el.dataset.id) S.selected = el.dataset.id;
    const s = cropSession(el);
    haptic();
    if (s.z > 1.05) { s.commit({ z: 1, tx: 0, ty: 0 }); return; }
    const u = s.at(x, y), qx = (u[0] - s.tx) / s.z, qy = (u[1] - s.ty) / s.z;
    s.commit({ z: TAP_ZOOM, tx: u[0] - TAP_ZOOM * qx, ty: u[1] - TAP_ZOOM * qy });
  };
  const tap = (s) => {
    const now = performance.now();
    if (s.thumb) { lastTap = null; select(s.id); return; }
    if (lastTap && lastTap.id === s.id && now - lastTap.t < 320 && Math.hypot(s.x - lastTap.x, s.y - lastTap.y) < 40) {
      clearTimeout(lastTap.timer);
      lastTap = null;
      doubleTap(s.el, s.x, s.y);
      return;
    }
    clearTimeout(lastTap?.timer);
    lastTap = { id: s.id, t: now, x: s.x, y: s.y, timer: 0 };
    // selecting answers at once; letting go of the selected photo waits a beat in case it's a double tap
    if (S.selected === s.id) lastTap.timer = setTimeout(() => { lastTap = null; if (S.selected === s.id) select(s.id); }, 320);
    else select(s.id);
  };

  document.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    const onStage = e.pointerType !== "mouse" && stage.contains(e.target);
    if (onStage) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pz) return;
    // a second finger on the collage: pinch the photo the first finger is on, else the one between them
    if (onStage && fingers.size >= 2) {
      const [a, b] = [...fingers.values()].slice(-2);
      const el = st && !st.thumb ? st.el : cellAt((a.x + b.x) / 2, (a.y + b.y) / 2) || cellAt(b.x, b.y) || cellAt(a.x, a.y);
      if (el) { startPinch(el); return; }
    }
    if (st) return;
    const el = e.target.closest(".cell[data-id]:not(.skeleton), .thumb[data-id]");
    if (!el) return;
    const touch = e.pointerType !== "mouse";
    st = { id: el.dataset.id, el, pid: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, touch, thumb: el.classList.contains("thumb"), lift: 0, mode: "pending" };
    // a touch on a gliding photo stops it where it is, and isn't a tap (like a scroll view)
    if (!st.thumb && el.classList.contains("fling")) { cropSession(el).commit(); st.caught = true; }
    else if (touch) el.classList.add(st.thumb ? "holding" : "pressing");
    // In the strip a finger scrolls; holding it still for a moment picks the photo up.
    if (touch && st.thumb) st.timer = setTimeout(() => st && st.mode === "pending" && startDrag(), 260);
  });
  document.addEventListener("pointermove", (e) => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pz) {
      if (!pz.pts.has(e.pointerId)) return;
      pz.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      movePinch();
      return;
    }
    if (!st || e.pointerId !== st.pid) return;
    st.x = e.clientX; st.y = e.clientY;
    if (st.mode === "pending") {
      const d = Math.hypot(st.x - st.x0, st.y - st.y0);
      if (d < (st.touch ? 8 : 5)) return;
      if (st.touch && st.thumb) { unpress(); clearTimeout(st.timer); st = null; return; } // it's a scroll
      lastTap = null;
      if (!st.thumb && st.id === S.selected) startPan(st.x0, st.y0);
      else startDrag();
    }
    if (st.mode === "pan") { movePan(); return; }
    moveGhost(st.x, st.y);
    const t = findTarget(st.x, st.y - st.lift);
    const prev = marked()[0];
    if (prev !== t) {
      prev?.classList.remove("target");
      t?.classList.add("target");
      if (t) haptic();
    }
  });
  const up = (e, cancel) => {
    const done = () => { fingers.delete(e.pointerId); if (!st && !pz) hands(false); };
    if (pz) { if (pz.pts.has(e.pointerId)) { fingers.delete(e.pointerId); endPinch(e.pointerId); } done(); return; }
    if (!st || e.pointerId !== st.pid) { done(); return; }
    clearTimeout(st.timer);
    unpress();
    const s = st;
    st = null;
    if (s.mode === "pending") { if (!cancel && !s.caught) tap(s); }
    else if (s.mode === "pan") endPan(s);
    else { st = s; endDrag(!cancel); st = null; }
    done();
  };
  document.addEventListener("pointerup", (e) => up(e, false));
  document.addEventListener("pointercancel", (e) => up(e, true));
  document.addEventListener("touchmove", (e) => { if (pz || (st && st.mode !== "pending")) e.preventDefault(); }, { passive: false });
  document.addEventListener("dragstart", (e) => { if (e.target.closest?.(".cell, .thumb")) e.preventDefault(); });
  stage.addEventListener("contextmenu", (e) => e.preventDefault());

  // Mouse wheel and trackpad pinch (which arrives as ctrl + wheel) zoom the photo under the pointer.
  let wheel = null, wheelTimer = 0;
  stage.addEventListener("wheel", (e) => {
    const el = e.target.closest(".cell[data-id]:not(.skeleton)");
    if (!el || pz || st) return;
    e.preventDefault();
    if (!wheel || wheel.el !== el) {
      if (wheel) wheel.commit();
      if (S.selected !== el.dataset.id) { S.selected = el.dataset.id; render(); hint(); }
      wheel = cropSession(el);
    }
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    const k = Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0025));
    const nz = clamp(wheel.z * k, 1, MAX_ZOOM);
    const u = wheel.at(e.clientX, e.clientY);
    const qx = (u[0] - wheel.tx) / wheel.z, qy = (u[1] - wheel.ty) / wheel.z;
    wheel.apply(nz, u[0] - nz * qx, u[1] - nz * qy);
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => { wheel.commit(); wheel = null; }, 180);
  }, { passive: false });

  // Safari on a Mac sends trackpad pinches as gesture events instead.
  if (!COARSE) {
    let g = null;
    stage.addEventListener("gesturestart", (e) => {
      const el = e.target.closest?.(".cell[data-id]:not(.skeleton)");
      if (!el || st || pz) return;
      e.preventDefault();
      if (S.selected !== el.dataset.id) { S.selected = el.dataset.id; render(); }
      const s = cropSession(el);
      g = { s, z0: s.z, tx0: s.tx, ty0: s.ty, u0: s.at(e.clientX, e.clientY) };
    });
    stage.addEventListener("gesturechange", (e) => {
      if (!g) return;
      e.preventDefault();
      const z = g.z0 * e.scale, vz = soft(z, 1, MAX_ZOOM);
      const qx = (g.u0[0] - g.tx0) / g.z0, qy = (g.u0[1] - g.ty0) / g.z0;
      g.s.apply(z, g.u0[0] - vz * qx, g.u0[1] - vz * qy);
    });
    stage.addEventListener("gestureend", (e) => { if (!g) return; e.preventDefault(); g.s.commit(); g = null; });
  }
}

/* Hints show once each, the first time they'd help. */
function once(key, msg) {
  try { if (localStorage.getItem(key)) return; localStorage.setItem(key, "1"); } catch { return; }
  setTimeout(() => toast(msg, 3600), 400);
}
const hint = () => once("collage.hint", COARSE ? "Pinch or double-tap to zoom. Drag to move it in its frame." : "Scroll to zoom. Drag to move it in its frame.");

/* ---------- export ---------- */
/* Draw a photo into a cell with its crop. Big downscales in one step alias, so the photo is halved
   until it's within 2x of the cell, then drawn. */
function drawCover(ctx, src, x, y, w, h, crop) {
  const { w: iw, h: ih } = dims(src);
  const t = cropT(crop, iw / ih, w / h);
  const pw = w * t.z * t.wc, ph = h * t.z * t.hc; // the photo's drawn size
  const left = w / 2 + t.tx * w - pw / 2, top = h / 2 + t.ty * h - ph / 2;
  let sx = (-left / pw) * iw, sy = (-top / ph) * ih, sw = (w / pw) * iw, sh = (h / ph) * ih;
  let img = src, tmp = null;
  while (sw > w * 2 && sh > h * 2) {
    const nw = Math.round(sw / 2), nh = Math.round(sh / 2);
    const c = document.createElement("canvas");
    c.width = nw; c.height = nh;
    const cx = c.getContext("2d");
    cx.imageSmoothingQuality = "high";
    cx.drawImage(img, sx, sy, sw, sh, 0, 0, nw, nh);
    if (tmp) tmp.width = tmp.height = 0;
    img = tmp = c; sx = 0; sy = 0; sw = nw; sh = nh;
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  if (tmp) tmp.width = tmp.height = 0;
}

/* Noir, the same math as the CSS preview: grayscale(1) contrast(1.25) brightness(.97). */
const NOIR = (() => {
  const lut = new Uint8ClampedArray(256);
  for (let l = 0; l < 256; l++) lut[l] = Math.round((((l / 255 - 0.5) * 1.25 + 0.5) * 0.97) * 255);
  return lut;
})();
function noir(ctx, x, y, w, h) {
  const d = ctx.getImageData(x, y, w, h), px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    const v = NOIR[Math.round(0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2])];
    px[i] = px[i + 1] = px[i + 2] = v;
  }
  ctx.putImageData(d, x, y);
}

/* Export opens its sheet at once with a quick preview (the copies already on screen) and prepares the
   full-size file behind it, with progress on the Save button. Up to CANVAS_MAX pixels that's one
   canvas. Past it, iOS Safari won't make the canvas, so the collage is drawn in strips and
   jpeg.worker.js encodes them into one JPEG as they come: 8K (up to 100 million pixels) works on a
   phone, and only one strip and the photos crossing it are in memory at a time. */
const SIZES = [1080, 2160, 4320, 8640];
const MAX_PIXELS = 100e6; // 8K at 3:4 is just under; taller formats come down to fit
const CANVAS_MAX = 16e6;
const TEX_MAX = 12e6; // a photo is never drawn into its strips from more than this many pixels
const CANCEL = new Error("cancel");
const canShareFiles = (() => {
  try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Uint8Array(1)], "t.jpg", { type: "image/jpeg" })] })); }
  catch { return false; }
})();

function exportSize() {
  const ar = ratio();
  let W = S.size, H = Math.round(W / ar);
  if (W * H > MAX_PIXELS) { W = Math.floor(Math.sqrt(MAX_PIXELS * ar)); H = Math.round(W / ar); }
  return [W, H];
}
const exportKey = () => JSON.stringify([solve() && cache.key, S.photos.map((p) => [p.id, p.crop]), S.frame, S.gutter, S.paper, S.look, exportSize()]);
function cellRects(W, H) {
  return cellsAt(W, H)
    .map((c) => ({ i: c.i, x0: Math.round(c.x), y0: Math.round(c.y), x1: Math.round(c.x + c.w), y1: Math.round(c.y + c.h) }))
    .filter((r) => r.x1 > r.x0 && r.y1 > r.y0);
}
const toBlob = (c, q) => new Promise((r) => c.toBlob(r, "image/jpeg", q));
async function decodeFull(p) {
  try { return await decode(p.blob); }
  catch { return await decode(p.small); } // an original too big to decode falls back to the working copy
}

/* The quick preview: the working copies already decoded on screen, 1400px on the long edge. */
async function preview() {
  const ar = ratio(), W = ar >= 1 ? 1400 : Math.round(1400 * ar), H = Math.round(W / ar);
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: S.look === "noir" });
  ctx.fillStyle = PAPERS[S.paper];
  ctx.fillRect(0, 0, W, H);
  for (const r of cellRects(W, H)) {
    const p = S.photos[r.i], img = stage.querySelector(`.cell[data-id="${p.id}"] img`);
    if (!img) continue;
    if (!img.naturalWidth) { try { await img.decode(); } catch { continue; } }
    drawCover(ctx, img, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, p.crop);
    if (S.look === "noir") noir(ctx, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
  }
  const blob = await toBlob(c, 0.9);
  c.width = c.height = 0;
  return URL.createObjectURL(blob);
}

/* Up to CANVAS_MAX: one canvas, the browser's own encoder. */
async function renderOne(W, H, job) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  try {
    const ctx = c.getContext("2d", { willReadFrequently: S.look === "noir" });
    ctx.fillStyle = PAPERS[S.paper];
    ctx.fillRect(0, 0, W, H);
    const rects = cellRects(W, H);
    let k = 0;
    for (const r of rects) {
      const src = await decodeFull(S.photos[r.i]);
      if (job.off) { release(src); throw CANCEL; }
      drawCover(ctx, src, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, S.photos[r.i].crop);
      release(src);
      if (S.look === "noir") noir(ctx, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
      job.tick(++k / (rects.length + 1));
    }
    const blob = await toBlob(c, 0.92);
    if (!blob) throw new Error("toBlob");
    return blob;
  } finally { c.width = c.height = 0; }
}

/* A photo at the resolution its cell needs, never more than the photo has (it's scaled up when the
   strip is drawn) and never more than TEX_MAX. */
async function texture(p, w, h) {
  const src = await decodeFull(p);
  const { w: iw, h: ih } = dims(src);
  const t = cropT(p.crop, iw / ih, w / h);
  const across = iw / (t.z * t.wc); // photo pixels across the cell
  const s = Math.min(1, across / w, Math.sqrt(TEX_MAX / (w * h)));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
  drawCover(c.getContext("2d"), src, 0, 0, c.width, c.height, p.crop);
  release(src);
  return c;
}

/* Past CANVAS_MAX: strips of about 4 million pixels, encoded in the worker while the next is drawn. */
async function renderStrips(W, H, job) {
  const rects = cellRects(W, H).sort((a, b) => a.y0 - b.y0);
  const SH = Math.max(16, Math.floor(Math.min(4e6 / W, H) / 16) * 16);
  const total = Math.ceil(H / SH);
  const worker = new Worker("/collage/jpeg.worker.js?v=7");
  job.worker = worker;
  const parts = [];
  let inflight = 0, done = 0, fail = null, wake = null, ended = null;
  const nudge = () => { const w = wake; wake = null; w?.(); };
  worker.onmessage = (e) => {
    const m = e.data;
    if (m.type === "chunk") { parts.push(m.out); inflight--; job.tick(++done / (total + 1)); }
    else if (m.type === "end") { parts.push(m.out); ended?.(); }
    else if (m.type === "error") { fail = new Error(m.message); ended?.(); }
    nudge();
  };
  worker.onerror = (e) => { fail = new Error(e.message || "worker"); nudge(); ended?.(); };
  worker.postMessage({ type: "start", W, H, quality: 92 });
  const c = document.createElement("canvas");
  c.width = W; c.height = SH;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingQuality = "high";
  const tex = new Map();
  try {
    for (let y = 0; y < H; y += SH) {
      const h = Math.min(SH, H - y), mono = [];
      ctx.fillStyle = PAPERS[S.paper];
      ctx.fillRect(0, 0, W, h);
      for (const r of rects) {
        if (r.y1 <= y || r.y0 >= y + h) continue;
        if (!tex.has(r)) tex.set(r, await texture(S.photos[r.i], r.x1 - r.x0, r.y1 - r.y0));
        if (job.off) throw CANCEL;
        ctx.drawImage(tex.get(r), r.x0, r.y0 - y, r.x1 - r.x0, r.y1 - r.y0);
        if (S.look === "noir") mono.push([r.x0, Math.max(0, r.y0 - y), r.x1, Math.min(h, r.y1 - y)]);
      }
      for (const [r, t] of tex) if (r.y1 <= y + h) { t.width = t.height = 0; tex.delete(r); } // done with that photo
      const data = ctx.getImageData(0, 0, W, h);
      while (inflight >= 2 && !fail && !job.off) await new Promise((res) => { wake = res; });
      if (fail) throw fail;
      if (job.off) throw CANCEL;
      worker.postMessage({ type: "strip", buffer: data.data.buffer, h, rects: mono }, [data.data.buffer]);
      inflight++;
    }
    await new Promise((res) => { ended = res; worker.postMessage({ type: "end" }); });
    if (fail) throw fail;
    return new Blob(parts, { type: "image/jpeg" });
  } finally {
    for (const t of tex.values()) t.width = t.height = 0;
    c.width = c.height = 0;
    worker.terminate();
  }
}

let lastExport = null, job = null, previewURL = null;
function cancelJob() {
  if (!job) return;
  job.off = true;
  job.worker?.terminate();
  job = null;
}

/* Export: the sheet comes up at once; the file follows. */
async function exportCollage() {
  if (!S.photos.length || busy) return;
  const back = $("#sheetBack");
  if (back.hidden) {
    haptic();
    const url = await preview();
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = url;
    $("#sheetImg").src = url;
    showBack(back);
    setSeg($("#sizeSeg"), String(S.size)); // measured once the sheet is on screen
    if (!COARSE) setTimeout(() => $("#sheetClose").focus({ preventScroll: true }), 50);
  }
  prepareFile();
}

const primary = () => (canShareFiles ? $("#shareBtn") : $("#downloadBtn"));
function sheetState(state, f = 0) {
  const share = $("#shareBtn"), dl = $("#downloadBtn"), [W, H] = exportSize();
  share.hidden = !canShareFiles;
  dl.classList.toggle("quiet", canShareFiles); // where sharing works it's the way into Photos, so it leads
  const ready = state === "ready";
  share.disabled = !ready;
  dl.classList.toggle("off", !ready);
  dl.setAttribute("aria-disabled", String(!ready));
  if (ready) { dl.href = lastExport.url; dl.download = lastExport.name; } else dl.removeAttribute("href");
  share.textContent = "Save or share";
  dl.textContent = "Download";
  if (state === "busy") primary().textContent = `Preparing ${Math.round(f * 100)}%`;
  $("#sheetMeta").textContent =
    state === "ready" ? `${lastExport.W} × ${lastExport.H} · ${(lastExport.blob.size / 1e6).toFixed(1)} MB`
    : state === "failed" ? "Too big for this device. Try 4K."
    : `${W} × ${H}`;
  $("#sheetTitle").textContent = state === "busy" ? "One moment." : state === "failed" ? "Too big." : "Ready.";
  $("#sheet").classList.toggle("busy", state === "busy");
  $("#sheetBar").style.transform = `scaleX(${state === "busy" ? f : 0})`;
}

function prepareFile() {
  const key = exportKey();
  if (lastExport && lastExport.key === key) { cancelJob(); sheetState("ready"); return; } // nothing changed since the last one
  cancelJob();
  const [W, H] = exportSize();
  const j = (job = { off: false, worker: null, tick: (f) => { if (job === j) sheetState("busy", f); } });
  sheetState("busy", 0);
  (W * H <= CANVAS_MAX ? renderOne : renderStrips)(W, H, j).then((blob) => {
    if (j.off) return;
    job = null;
    const d = new Date(), pad = (v) => String(v).padStart(2, "0");
    const name = `collage-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.jpg`;
    if (lastExport) URL.revokeObjectURL(lastExport.url);
    lastExport = { key, blob, name, W, H, url: URL.createObjectURL(blob), file: new File([blob], name, { type: "image/jpeg" }) };
    sheetState("ready");
    haptic(true);
  }).catch((err) => {
    if (j.off || err === CANCEL) return;
    job = null;
    console.error(err);
    sheetState("failed");
  });
}

function closeSheet() {
  cancelJob();
  hideBack($("#sheetBack"));
  if (!COARSE) $("#exportBtn").focus({ preventScroll: true });
}
function showBack(back) {
  clearTimeout(back._hide);
  document.body.classList.add("pushed");
  clearTimeout(toastTimer); $("#toast").classList.remove("on");
  back.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => back.classList.add("on")));
}
function hideBack(back) {
  back.classList.remove("on");
  if ($$(".sheet-back.on").length === 0) document.body.classList.remove("pushed");
  back._hide = setTimeout(() => { back.hidden = true; }, REDUCED ? 0 : 420);
}

/* Start over asks first, in a sheet of the app's own. */
let asking = null;
function ask() {
  const back = $("#askBack");
  showBack(back);
  haptic();
  if (!COARSE) setTimeout(() => $("#askNo").focus({ preventScroll: true }), 50);
  return new Promise((res) => { asking = res; });
}
function answer(yes) {
  if (!asking) return;
  const res = asking;
  asking = null;
  hideBack($("#askBack"));
  res(yes);
}

/* On a phone a sheet can be pulled down to close it, like the system's own. */
function bindSheetDrag(back, close) {
  const sheet = back.querySelector(".sheet");
  let d = null;
  sheet.addEventListener("pointerdown", (e) => {
    if (!SHEET.matches || e.pointerType === "mouse" || d || e.target.closest("button, a")) return;
    d = { id: e.pointerId, y0: e.clientY, y: e.clientY, t: e.timeStamp, v: 0, on: false };
  });
  sheet.addEventListener("pointermove", (e) => {
    if (!d || e.pointerId !== d.id) return;
    const dy = e.clientY - d.y0;
    if (!d.on) {
      if (Math.abs(dy) < 6) return;
      d.on = true;
      try { sheet.setPointerCapture(d.id); } catch {}
      sheet.style.transition = "none";
    }
    if (e.timeStamp > d.t) d.v = (e.clientY - d.y) / (e.timeStamp - d.t);
    d.y = e.clientY; d.t = e.timeStamp;
    const y = dy >= 0 ? dy : -Math.sqrt(-dy) * 2; // upwards it only gives a little
    sheet.style.transform = `translateY(${y}px)`;
    const k = 1 - clamp(y / sheet.offsetHeight, 0, 1);
    back.style.backgroundColor = `rgba(15,14,13,${(0.7 * k).toFixed(3)})`;
    document.body.classList.add("pulling");
    document.body.style.setProperty("--push", k.toFixed(3));
  });
  const end = (e) => {
    if (!d || e.pointerId !== d.id) return;
    const g = d;
    d = null;
    if (!g.on) return;
    const dy = g.y - g.y0, quick = e.timeStamp - g.t < 80 && g.v > 0.4;
    sheet.style.transition = ""; sheet.style.transform = ""; back.style.backgroundColor = "";
    document.body.classList.remove("pulling"); document.body.style.removeProperty("--push");
    if (e.type === "pointerup" && (dy > sheet.offsetHeight * 0.3 || (quick && dy > 16))) { haptic(); close(); }
  };
  sheet.addEventListener("pointerup", end);
  sheet.addEventListener("pointercancel", end);
  sheet.addEventListener("touchmove", (e) => { if (d && d.on) e.preventDefault(); }, { passive: false });
}

/* ---------- wiring ---------- */
function bind() {
  const fileIn = $("#fileIn"), replaceIn = $("#replaceIn");
  const pick = () => fileIn.click();
  $("#headAdd").addEventListener("click", (e) => { if (inBody(e)) pick(); });
  $("#emptyAdd").addEventListener("click", (e) => { e.stopPropagation(); pick(); });
  fileIn.addEventListener("change", () => { addFiles(fileIn.files); fileIn.value = ""; });
  replaceIn.addEventListener("change", () => { const id = replaceIn.dataset.id; replacePhoto(id, replaceIn.files[0]); replaceIn.value = ""; });

  // Tapping the empty stage adds photos; tapping around the collage clears a selection or closes the sheet.
  wrap.addEventListener("click", (e) => {
    if (!inBody(e) || e.target.closest(".cell:not(.skeleton), .btn")) return;
    if (!S.photos.length) { pick(); return; }
    if (S.selected) { S.selected = null; render(); }
    else if (S.tab) { S.tab = null; render(); }
  });

  // drop photos (or a folder) anywhere
  const drop = $("#drop");
  let depth = 0;
  const hasFiles = (e) => Array.from(e.dataTransfer?.types || []).includes("Files");
  addEventListener("dragenter", (e) => { if (!hasFiles(e)) return; e.preventDefault(); depth++; drop.classList.add("on"); });
  addEventListener("dragover", (e) => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; });
  addEventListener("dragleave", (e) => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) drop.classList.remove("on"); });
  addEventListener("drop", async (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); depth = 0; drop.classList.remove("on");
    addFiles(await filesFromDrop(e.dataTransfer));
  });
  addEventListener("paste", (e) => {
    const files = Array.from(e.clipboardData?.files || []);
    if (files.length) { e.preventDefault(); addFiles(files); }
  });

  addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); exportCollage(); return; }
    if (e.target.closest("input")) return;
    if ((e.key === "Delete" || e.key === "Backspace") && S.selected && !asking) { e.preventDefault(); removePhoto(S.selected); }
    if (e.key === "Escape") {
      if (asking) answer(false);
      else if (!$("#sheetBack").hidden) closeSheet();
      else if (S.selected) { S.selected = null; render(); }
      else if (S.tab) { S.tab = null; render(); }
    }
  });

  // the selection bar
  $("#doneBtn").addEventListener("click", (e) => { if (!inBody(e)) return; S.selected = null; haptic(); render(); });
  $("#removeBtn").addEventListener("click", (e) => { if (inBody(e) && S.selected) removePhoto(S.selected); });
  $("#fitBtn").addEventListener("click", (e) => {
    const p = S.photos.find((q) => q.id === S.selected);
    if (!inBody(e) || !p) return;
    p.crop = null; saveCrop(p); haptic(); render();
  });
  $("#replaceBtn").addEventListener("click", (e) => { if (!inBody(e) || !S.selected) return; replaceIn.dataset.id = S.selected; replaceIn.click(); });
  $("#newBtn").addEventListener("click", (e) => { if (!inBody(e)) return; closeSheet(); startOver(); });

  // tabs: tapping a tab opens its pane, tapping it again closes it
  $("#tabs").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-v]");
    if (!b || !inBody(e)) return;
    S.tab = S.tab === b.dataset.v ? null : b.dataset.v;
    haptic();
    render();
  });
  bindSeg($("#modeSeg"), (v) => { S.mode = v; S.variant = 0; if (v !== "strips") S.counts = null; render(); });
  bindSeg($("#formatSeg"), (v) => {
    S.format = v;
    if (!REDUCED) morph();
    render();
  });
  bindSeg($("#colorSeg"), (v) => { S.paper = v; render(); });
  bindSeg($("#lookSeg"), (v) => { S.look = v; render(); });
  bindSeg($("#sizeSeg"), (v) => { S.size = +v; setSeg($("#sizeSeg"), v); writeURL(); prepareFile(); });

  $("#shuffleBtn").addEventListener("click", (e) => {
    if (!inBody(e)) return;
    const opts = solve().options || 1;
    S.counts = null;
    S.variant = (S.variant + 1) % opts;
    haptic();
    render();
  });
  $("#rowsField").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled || !inBody(e)) return;
    const counts = solve().counts || [S.photos.length];
    if (b.dataset.rows === "add") S.counts = addRow(counts);
    else if (b.dataset.rows === "remove") S.counts = removeRow(counts);
    else S.counts = stepCounts(counts, +b.dataset.row, +b.dataset.d);
    haptic();
    render();
  });

  $("#exportBtn").addEventListener("click", (e) => { if (inBody(e)) exportCollage(); });
  $("#sheetClose").addEventListener("click", closeSheet);
  $("#sheetBack").addEventListener("click", (e) => { if (e.target === e.currentTarget) closeSheet(); });
  bindSheetDrag($("#sheetBack"), closeSheet);
  $("#askYes").addEventListener("click", (e) => { if (inBody(e)) answer(true); });
  $("#askNo").addEventListener("click", (e) => { if (inBody(e)) answer(false); });
  $("#askBack").addEventListener("click", (e) => { if (e.target === e.currentTarget) answer(false); });
  bindSheetDrag($("#askBack"), () => answer(false));
  $("#downloadBtn").addEventListener("click", (e) => { if (job || !lastExport) e.preventDefault(); });
  $("#shareBtn").addEventListener("click", async (e) => {
    if (!lastExport || job || !inBody(e)) return;
    try { await navigator.share({ files: [lastExport.file] }); }
    catch (err) { if (err.name !== "AbortError") toast("Couldn't open sharing. Use Download."); }
  });

  document.addEventListener("touchstart", () => {}, { passive: true });
  addEventListener("pagehide", writeURLNow);

  // iOS: no pinch-zooming the app itself
  for (const t of ["gesturestart", "gesturechange"]) document.addEventListener(t, (e) => e.preventDefault());

  // Re-fit whenever the stage area changes size, including every frame while the sheet slides.
  new ResizeObserver(() => { fitStage(); syncSliders(); }).observe(wrap);
  SHEET.addEventListener("change", () => { render(); refreshSegs(); });
  addEventListener("resize", () => refreshSegs());
  if (document.fonts) document.fonts.ready.then(() => { refreshSegs(); syncSliders(); syncSheet(); });

  bindSliders();
  bindGestures();
}

readURL();
if (COARSE) {
  $(".empty-title").textContent = "Add your photos.";
  $("#emptyNote").textContent = "Up to 30. Nothing leaves your phone.";
}
bind();
render();
restore().then(() => {
  if (!S.photos.length) return;
  render();
  setTimeout(() => { for (const p of S.photos) if (wantsSharp(p)) sharpen(p); }, 1200); // zoomed ones sharpen once things settle
}).finally(() => document.body.classList.remove("booting"));

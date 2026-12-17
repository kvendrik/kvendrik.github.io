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
const THUMB_EDGE = 200;
const MAX_CANVAS = 16e6; // iOS Safari refuses canvases above ~16.7 million pixels

/* ---------- state ---------- */
const S = {
  photos: [], // { id, blob (original), small, thumb (blobs), url, turl, a, name }
  mode: "strips", counts: null, variant: 0,
  format: "3:4", frame: 1, gutter: 0.65, paper: "black", look: "noir", size: 2160,
  selected: null,
  tab: null, // the open pane of the phone sheet; null = closed
};
let uid = 0;

/* Settings live in the URL so a look can be shared or bookmarked. Photos never do. */
function readURL() {
  const q = new URLSearchParams(location.search);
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
  const size = pick("size", (v) => ["1080", "2160", "3240"].includes(v)); if (size) S.size = +size;
  const rows = pick("rows", (v) => /^\d+(-\d+)*$/.test(v)); if (rows) S.counts = rows.split("-").map(Number);
  S.variant = Math.max(0, parseInt(q.get("v") || "0", 10) || 0);
}
function writeURL() {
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
  if (url !== location.pathname + location.search) history.replaceState(null, "", url);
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
function toast(msg, ms = 2600) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("on");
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
const record = (p) => ({ id: p.id, blob: p.blob, small: p.small, thumb: p.thumb, a: p.a, name: p.name });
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
    S.photos.push({ ...r, url: URL.createObjectURL(r.small), turl: URL.createObjectURL(r.thumb || r.small) });
    uid = Math.max(uid, parseInt(r.id.slice(1), 10) || 0);
  }
  savedOrder = order;
  if (S.photos.length && S.counts && S.counts.reduce((s, c) => s + c, 0) !== S.photos.length) S.counts = null;
}
const forget = (p) => setTimeout(() => { URL.revokeObjectURL(p.url); URL.revokeObjectURL(p.turl); }, 1000);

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
const stage = $("#stage"), wrap = $("#stageWrap"), thumbs = $("#thumbs"), body = $("#sheetBody");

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
  stage.classList.toggle("is-empty", empty);
  stage.classList.toggle("noir", S.look === "noir");
  stage.classList.toggle("light", S.paper !== "black");
  stage.classList.toggle("has-sel", !!S.selected);
  thumbs.classList.toggle("noir", S.look === "noir");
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
        img.src = p.url;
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
    if (p) el.setAttribute("aria-label", `Photo ${c.i + 1}`);
  }
  for (const el of $$(".cell", stage)) {
    if (keep.has(el.dataset.id) || el.classList.contains("gone")) continue;
    if (REDUCED || el.classList.contains("skeleton")) { el.remove(); continue; }
    el.classList.add("gone");
    setTimeout(() => el.remove(), 220);
  }

  renderThumbs();
  renderControls();
  syncSheet();
  writeURL();
  saveOrder();
}

function renderThumbs() {
  const ids = new Set(S.photos.map((p) => p.id));
  for (const el of $$(".thumb", thumbs)) if (!ids.has(el.dataset.id)) el.remove();
  S.photos.forEach((p, i) => {
    let el = thumbs.querySelector(`.thumb[data-id="${p.id}"]`);
    if (!el) {
      el = document.createElement("div");
      el.className = "thumb";
      el.dataset.id = p.id;
      el.tabIndex = 0;
      el.setAttribute("role", "button");
      el.innerHTML = `<img alt="" draggable="false" decoding="async"><span class="n"></span>`;
      el.querySelector("img").src = p.turl;
    }
    el.querySelector(".n").textContent = String(i + 1).padStart(2, "0");
    el.setAttribute("aria-label", `Photo ${i + 1}${p.id === S.selected ? ", selected" : ""}`);
    el.classList.toggle("selected", p.id === S.selected);
    if (thumbs.children[i + 1] !== el) thumbs.insertBefore(el, thumbs.children[i + 1] || null); // after the + button
  });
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

  const opts = res.options || 1;
  $("#shuffleBtn").disabled = opts < 2;
  $("#shuffleCount").textContent = opts > 1 ? `${(S.variant % opts) + 1}/${opts}` : "";

  const rf = $("#rowsField");
  rf.hidden = S.mode !== "strips" || n < 2;
  if (!rf.hidden) renderRows(res.counts || [n]);

  const i = S.photos.findIndex((p) => p.id === S.selected);
  const bar = $("#selbar"), wasHidden = bar.hidden;
  bar.hidden = i < 0;
  if (i >= 0) {
    $("#selN").textContent = `No. ${String(i + 1).padStart(2, "0")}`;
    if (wasHidden && !REDUCED) { bar.classList.remove("enter"); void bar.offsetWidth; bar.classList.add("enter"); }
  }
  $("#tabs").hidden = SHEET.matches && i >= 0; // on a phone the selection bar takes the tab bar's place
  setSeg($("#tabs"), S.tab);
  $("#clearBtn").hidden = n === 0;
  $("#reorderHint").textContent = n > 1 ? (COARSE ? "· Hold one, drag it onto another" : "· Drag one onto another to swap") : "";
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
  const thumb = await shrink(src, THUMB_EDGE, 0.8);
  release(src);
  const p = { id: `p${++uid}`, blob, small, thumb, a: w / h, name: file.name || "", url: URL.createObjectURL(small), turl: URL.createObjectURL(thumb) };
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
  const [p] = S.photos.splice(i, 1);
  forget(p);
  DB.del("photos", p.id);
  if (S.selected === id) S.selected = null;
  resetStructure();
  haptic(true);
  render();
}

function startOver() {
  if (!S.photos.length) return;
  if (!confirm("Start over? This takes every photo out of the collage.")) return;
  for (const p of S.photos) forget(p);
  S.photos = [];
  S.selected = null; S.counts = null; S.variant = 0; S.tab = null;
  DB.clear("photos"); DB.clear("meta"); savedOrder = "";
  render();
}

function select(id) {
  S.selected = S.selected === id ? null : id;
  haptic();
  render();
  if (S.selected && !SHEET.matches) thumbs.querySelector(`.thumb[data-id="${id}"]`)?.scrollIntoView({ inline: "nearest", block: "nearest", behavior: REDUCED ? "auto" : "smooth" });
}

/* ---------- rearranging: drag a photo onto another to swap them ---------- */
function bindDrag() {
  let st = null;
  const findTarget = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest(".cell[data-id]:not(.skeleton), .thumb[data-id]");
    return el && el.dataset.id !== st.id ? el : null;
  };
  const marked = () => $$(".cell.target, .thumb.target");
  // on touch the picture rides above the finger, and the drop point is where the picture is
  const moveGhost = (x, y) => { st.ghost.style.transform = `translate(${x - 46}px, ${y - 46 - st.lift}px) rotate(-2deg)`; };
  const start = () => {
    st.started = true;
    clearTimeout(st.timer);
    st.el.classList.remove("pressing", "holding");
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
  const finish = (drop) => {
    if (!st) return;
    clearTimeout(st.timer);
    st.el.classList.remove("pressing", "holding");
    if (st.started) {
      const t = drop ? findTarget(st.x, st.y - st.lift) : null;
      st.ghost.remove();
      for (const el of $$(".lifted")) el.classList.remove("lifted");
      for (const el of marked()) el.classList.remove("target");
      if (t) {
        const a = S.photos.findIndex((p) => p.id === st.id), b = S.photos.findIndex((p) => p.id === t.dataset.id);
        [S.photos[a], S.photos[b]] = [S.photos[b], S.photos[a]];
        haptic(true);
        render();
      }
    }
    st = null;
  };

  document.addEventListener("pointerdown", (e) => {
    if (st || e.button > 0) return;
    const el = e.target.closest(".cell[data-id]:not(.skeleton), .thumb[data-id]");
    if (!el) return;
    const touch = e.pointerType !== "mouse";
    st = { id: el.dataset.id, el, pid: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, started: false, touch, thumb: el.classList.contains("thumb"), lift: 0 };
    if (touch) el.classList.add(st.thumb ? "holding" : "pressing");
    // In the tray a finger scrolls; holding it still for a moment picks the photo up.
    if (touch && st.thumb) st.timer = setTimeout(() => st && !st.started && start(), 260);
  });
  document.addEventListener("pointermove", (e) => {
    if (!st || e.pointerId !== st.pid) return;
    st.x = e.clientX; st.y = e.clientY;
    if (!st.started) {
      const d = Math.hypot(st.x - st.x0, st.y - st.y0);
      if (d < (st.touch ? 8 : 5)) return;
      if (st.touch && st.thumb) { finish(false); return; } // it's a scroll
      start();
    }
    moveGhost(st.x, st.y);
    const t = findTarget(st.x, st.y - st.lift);
    const prev = marked()[0];
    if (prev !== t) {
      prev?.classList.remove("target");
      t?.classList.add("target");
      if (t) haptic();
    }
  });
  document.addEventListener("pointerup", (e) => {
    if (!st || e.pointerId !== st.pid) return;
    if (!st.started) {
      const id = st.id;
      clearTimeout(st.timer);
      st.el.classList.remove("pressing", "holding");
      st = null;
      select(id);
      return;
    }
    finish(true);
  });
  document.addEventListener("pointercancel", (e) => { if (st && e.pointerId === st.pid) finish(false); });
  document.addEventListener("touchmove", (e) => { if (st && st.started) e.preventDefault(); }, { passive: false });
  document.addEventListener("dragstart", (e) => { if (e.target.closest?.(".cell, .thumb")) e.preventDefault(); });
  for (const el of [stage, thumbs]) el.addEventListener("contextmenu", (e) => e.preventDefault());
}

/* ---------- export ---------- */
/* Big downscales in one step alias; halve the photo until it's within 2x of the cell, then draw. */
function drawCover(ctx, src, x, y, w, h) {
  const { w: iw, h: ih } = dims(src);
  const ca = w / h, ia = iw / ih;
  let sw = iw, sh = ih;
  if (ia > ca) sw = ih * ca; else sh = iw / ca;
  let sx = (iw - sw) / 2, sy = (ih - sh) / 2;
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

let lastExport = null;
async function exportCollage() {
  if (!S.photos.length || busy) return;
  const btn = $("#exportBtn");
  btn.disabled = true;
  haptic();
  const ar = ratio();
  let W = S.size, H = Math.round(W / ar);
  if (W * H > MAX_CANVAS) { const k = Math.sqrt(MAX_CANVAS / (W * H)); W = Math.floor(W * k); H = Math.round(W / ar); }
  try {
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d", { willReadFrequently: S.look === "noir" });
    ctx.fillStyle = PAPERS[S.paper];
    ctx.fillRect(0, 0, W, H);
    const cells = cellsAt(W, H);
    let k = 0;
    for (const c of cells) {
      btn.textContent = `${++k}/${cells.length}`;
      progress(k - 1, cells.length);
      const x0 = Math.round(c.x), y0 = Math.round(c.y), x1 = Math.round(c.x + c.w), y1 = Math.round(c.y + c.h);
      if (x1 - x0 < 1 || y1 - y0 < 1) continue;
      const src = await decode(S.photos[c.i].blob);
      drawCover(ctx, src, x0, y0, x1 - x0, y1 - y0);
      release(src);
      if (S.look === "noir") noir(ctx, x0, y0, x1 - x0, y1 - y0);
    }
    const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.92));
    canvas.width = canvas.height = 0;
    if (!blob) throw new Error("toBlob");
    const d = new Date(), pad = (v) => String(v).padStart(2, "0");
    const name = `collage-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.jpg`;
    if (lastExport) URL.revokeObjectURL(lastExport.url);
    lastExport = { blob, name, url: URL.createObjectURL(blob), W, H, file: new File([blob], name, { type: "image/jpeg" }) };
    openSheet();
  } catch (err) {
    console.error(err);
    toast("Export failed. Try a smaller width.");
  } finally {
    btn.textContent = "Export";
    btn.disabled = !S.photos.length;
    progress(0, 0);
  }
}

function openSheet() {
  const back = $("#sheetBack");
  $("#sheetImg").src = lastExport.url;
  $("#sheetMeta").textContent = `${lastExport.W} × ${lastExport.H} · JPEG · ${(lastExport.blob.size / 1e6).toFixed(1)} MB`;
  const dl = $("#downloadBtn");
  dl.href = lastExport.url; dl.download = lastExport.name;
  const canShare = !!(navigator.canShare && navigator.canShare({ files: [lastExport.file] }));
  $("#shareBtn").hidden = !canShare;
  dl.classList.toggle("quiet", canShare); // where sharing works it's the way into Photos, so it leads
  $("#sheetHint").hidden = !COARSE;
  back.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => back.classList.add("on")));
  haptic(true);
  setTimeout(() => (canShare ? $("#shareBtn") : $("#sheetClose")).focus({ preventScroll: true }), 50);
}
function closeSheet() {
  const back = $("#sheetBack");
  back.classList.remove("on");
  setTimeout(() => { back.hidden = true; }, REDUCED ? 0 : 420);
  if (!COARSE) $("#exportBtn").focus({ preventScroll: true });
}

/* ---------- wiring ---------- */
function bind() {
  const fileIn = $("#fileIn"), replaceIn = $("#replaceIn");
  const pick = () => fileIn.click();
  for (const b of ["#addBtn", "#headAdd"]) $(b).addEventListener("click", (e) => { if (inBody(e)) pick(); });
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

  thumbs.addEventListener("keydown", (e) => {
    const t = e.target.closest(".thumb");
    if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(t.dataset.id); }
  });
  addEventListener("keydown", (e) => {
    if (e.target.closest("input")) return;
    if ((e.key === "Delete" || e.key === "Backspace") && S.selected) { e.preventDefault(); removePhoto(S.selected); }
    if (e.key === "Escape") {
      if (!$("#sheetBack").hidden) closeSheet();
      else if (S.selected) { S.selected = null; render(); }
      else if (S.tab) { S.tab = null; render(); }
    }
  });

  // the selection bar
  $("#doneBtn").addEventListener("click", (e) => { if (!inBody(e)) return; S.selected = null; haptic(); render(); });
  $("#removeBtn").addEventListener("click", (e) => { if (inBody(e) && S.selected) removePhoto(S.selected); });
  $("#replaceBtn").addEventListener("click", (e) => { if (!inBody(e) || !S.selected) return; replaceIn.dataset.id = S.selected; replaceIn.click(); });
  $("#clearBtn").addEventListener("click", (e) => { if (inBody(e)) startOver(); });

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
    if (!REDUCED) { stage.classList.add("morph"); clearTimeout(stage._morph); stage._morph = setTimeout(() => stage.classList.remove("morph"), 480); }
    render();
  });
  bindSeg($("#colorSeg"), (v) => { S.paper = v; render(); });
  bindSeg($("#lookSeg"), (v) => { S.look = v; render(); });
  bindSeg($("#sizeSeg"), (v) => { S.size = +v; render(); });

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
  $("#shareBtn").addEventListener("click", async (e) => {
    if (!lastExport || !inBody(e)) return;
    try { await navigator.share({ files: [lastExport.file] }); }
    catch (err) { if (err.name !== "AbortError") toast("Couldn't open sharing. Use Download."); }
  });

  // iOS: no pinch-zooming the app itself
  for (const t of ["gesturestart", "gesturechange"]) document.addEventListener(t, (e) => e.preventDefault());

  // Re-fit whenever the stage area changes size, including every frame while the sheet slides.
  new ResizeObserver(() => { fitStage(); syncSliders(); }).observe(wrap);
  SHEET.addEventListener("change", () => { render(); refreshSegs(); });
  addEventListener("resize", () => refreshSegs());
  if (document.fonts) document.fonts.ready.then(() => { refreshSegs(); syncSliders(); syncSheet(); });

  bindSliders();
  bindDrag();
}

readURL();
if (COARSE) {
  $(".empty-title").textContent = "Add your photos.";
  $("#emptyNote").textContent = "Up to 30. Nothing leaves your phone.";
}
bind();
render();
restore().then(() => { if (S.photos.length) render(); }).finally(() => document.body.classList.remove("booting"));

/* Collage: drop photos and videos in, get an editorial collage that lays itself out.
   Everything runs in the browser. Photos are never uploaded; they're kept on this device (IndexedDB)
   so the collage survives Safari unloading the tab. */
import { buildLayout, place, stepCounts, addRow, removeRow } from "./layout.mjs?v=4";
import * as BW from "./bw.mjs?v=2";
import { isVideo, readVideo, playback } from "./video.mjs?v=1";
import { mountCaption, drawCaption, chinOf, bandOf, handReady, newSeed, clean as cleanCaption } from "./caption.mjs?v=6";
import { createEditor, decode as decodeTree, encode as encodeTree } from "./layout-edit.mjs?v=5";
import * as Library from "./library.mjs?v=7";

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
  photos: [], // { id, blob (original), video, small (working copy or poster), url, turl, a, name, crop }
  mode: "strips", counts: null, variant: 0,
  format: "3:4", frame: 1, gutter: 0.65, paper: "black", look: "noir", size: 4320,
  contrast: 0, grain: 0, // black and white, for the whole collage (bw.mjs); each photo has its own edit
  selected: null, adjust: false,
  tab: null, // the open pane of the phone sheet; null = closed
  caption: { text: "", seed: 0 },
  slots: null, // the frames' shapes once a swap or replace pinned them (see shapes()); null = the photos' own // the handwritten line on the chin (caption.mjs); on this device, never in the URL
  tree: null, // a layout made by hand (layout-edit.mjs): { t, ids, base }; null = the preset
};
let uid = 0;
const tabId = crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
const videoCount = () => S.photos.filter((p) => p.video).length;
const hasVideo = () => S.photos.some((p) => p.video);
let movieWidth = 1080;
const movieDuration = () => Math.max(0, ...S.photos.map((p) => Number.isFinite(p.duration) ? p.duration : 0));
BW.install(S, { save: (p) => saveCrop(p) });
let cap = null; // the caption on the chin (caption.mjs), mounted in bind()
let capTab = null; // the pane open when writing began

/* Settings live in the URL so a look can be shared or bookmarked. Photos never do. They're also
   saved on every change, at once; the address bar follows a moment later (not every frame of a
   slider). A refresh in that moment reloads the address bar's older settings, so an address this
   app wrote itself never overrides the saved ones; a link someone shares still does. */
function readURL() {
  let saved = "", mine = [];
  try { saved = localStorage.getItem("collage.settings") || ""; mine = JSON.parse(localStorage.getItem("collage.urls") || "[]"); } catch {}
  const own = location.search === "" || mine.includes(location.search) || location.search === `?${saved}`;
  const q = new URLSearchParams(own && saved ? saved : location.search);
  const pick = (k, ok) => (q.has(k) && ok(q.get(k)) ? q.get(k) : null);
  const mode = pick("layout", (v) => ["auto", "strips", "mosaic"].includes(v));
  if (mode) S.mode = mode;
  const fmt = pick("format", (v) => FORMATS[v.replace("x", ":")]);
  if (fmt) S.format = fmt.replace("x", ":");
  const num = (k, lo, hi) => { const v = parseFloat(q.get(k)); return Number.isFinite(v) ? clamp(v, lo, hi) : null; };
  S.frame = num("frame", 0, 5) ?? S.frame;
  S.gutter = num("gutter", 0, 8) ?? S.gutter;
  const paper = pick("paper", (v) => PAPERS[v]); if (paper) S.paper = paper;
  const look = pick("look", BW.validLook); if (look) S.look = look;
  S.contrast = num("contrast", -100, 100) ?? S.contrast;
  S.grain = num("grain", 0, 100) ?? (look ? BW.Develop.LOOKS[look].grain || 0 : S.grain);
  const size = pick("size", (v) => /^\d+$/.test(v)); if (size) S.size = [1080, 2160, 4320, 8640].reduce((a, b) => (Math.abs(b - size) < Math.abs(a - size) ? b : a));
  const rows = pick("rows", (v) => /^\d+(-\d+)*$/.test(v)); if (rows) S.counts = rows.split("-").map(Number);
  S.variant = Math.max(0, parseInt(q.get("v") || "0", 10) || 0);
  const tree = q.has("tree") && decodeTree(q.get("tree")); if (tree) S.tree = { t: tree, ids: null, base: null };
  ownURL(location.search); // a shared link, once opened, is this collage's own
}
let urlTimer = 0;
function settingsQuery() {
  const q = new URLSearchParams();
  q.set("layout", S.mode);
  if (S.mode === "strips" && S.counts) q.set("rows", S.counts.join("-"));
  if (S.variant) q.set("v", S.variant);
  q.set("format", S.format.replace(":", "x"));
  q.set("frame", +S.frame.toFixed(2));
  q.set("gutter", +S.gutter.toFixed(2));
  q.set("paper", S.paper);
  q.set("look", S.look);
  if (BW.isBW()) { q.set("contrast", S.contrast); q.set("grain", S.grain); }
  q.set("size", S.size);
  if (S.tree) q.set("tree", encodeTree(S.tree.t));
  return String(q);
}
function writeURL() {
  try { localStorage.setItem("collage.settings", settingsQuery()); } catch {}
  clearTimeout(urlTimer); urlTimer = setTimeout(writeURLNow, 250);
}
function writeURLNow() {
  clearTimeout(urlTimer);
  const q = settingsQuery(), url = `${location.pathname}?${q}`;
  if (url !== location.pathname + location.search) try { history.replaceState(null, "", url); } catch {}
  try { localStorage.setItem("collage.settings", q); } catch {}
  ownURL(`?${q}`);
}
// the addresses this collage has written lately: a refresh may reload any of them
function ownURL(search) {
  if (!search) return;
  try {
    const list = JSON.parse(localStorage.getItem("collage.urls") || "[]").filter((u) => u !== search);
    list.push(search);
    localStorage.setItem("collage.urls", JSON.stringify(list.slice(-50)));
  } catch {}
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
// On a phone the toast sits just above the bottom panel, never over the tab bar, the selection bar
// or an open pane, and it follows the panel as a pane opens or closes under it.
function placeToast() {
  const t = $("#toast"), top = $("#panel").getBoundingClientRect().top; // top is 0 when there's no panel (an empty collage)
  if (SHEET.matches) { Object.assign(t.style, { bottom: top && !inLibrary() ? `${Math.round(innerHeight - top + 12)}px` : "", left: "", maxWidth: "" }); return; }
  // beside a sidebar the hint sits over the collage, never over the controls
  const r = $("#stageWrap").getBoundingClientRect(), st = $("#stage").getBoundingClientRect();
  if (!r.width || !st.width || inLibrary() || !$("#panel").getBoundingClientRect().width) { Object.assign(t.style, { left: "", bottom: "", maxWidth: "" }); return; }
  Object.assign(t.style, { left: `${Math.round(st.left + st.width / 2)}px`, bottom: `${Math.round(innerHeight - r.bottom + 16)}px`, maxWidth: `${Math.round(Math.max(240, Math.min(340, st.width - 24)))}px` });
}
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
  placeToast();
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
    keys: (store) => safe(run(store, "readonly", (s) => s.getAllKeys())),
  };
})();
const record = (p) => ({ id: p.id, blob: p.blob, video: p.video, duration: p.duration, small: p.small, thumb: p.thumb, a: p.a, name: p.name, crop: p.crop || null, edit: p.edit || null });
let savedOrder = "";
function saveOrder() {
  const order = S.photos.map((p) => p.id).join(",");
  if (order === savedOrder) return;
  savedOrder = order;
  DB.put("meta", "order", order);
}
// pinned frames go with the order they were pinned for
let savedSlots = "", slotsLoaded = false;
function saveSlots() {
  if (!slotsLoaded) return; // a render before the saved collage is back mustn't overwrite it
  const v = JSON.stringify(S.slots ? { ids: S.photos.map((p) => p.id).join(","), slots: S.slots } : null);
  if (v === savedSlots) return;
  savedSlots = v;
  try { localStorage.setItem("collage.slots", v); } catch {}
}
// the caption is kept on this device with the photos (a shared link carries the look, not the words)
let savedCaption = "";
function saveCaption() {
  const v = JSON.stringify(S.caption);
  if (v === savedCaption) return;
  savedCaption = v;
  try { localStorage.setItem("collage.caption", v); } catch {}
}
function loadCaption() {
  try {
    const c = JSON.parse(localStorage.getItem("collage.caption") || "null");
    if (c && typeof c.text === "string") S.caption = { text: c.text.slice(0, 48), seed: c.seed >>> 0 };
  } catch {}
  savedCaption = JSON.stringify(S.caption);
}

async function restore() {
  await Library.ready; // a switch between collages that was cut short is finished first (library.mjs)
  const order = (await DB.get("meta", "order")) || "";
  const ids = order.split(",").filter(Boolean);
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem("collage.history") || "null"); } catch {}
  const want = new Set(ids);
  if (saved) for (const d of [...saved.past, ...saved.future, saved.cur]) if (d) for (const id of d.ids) want.add(id);
  const byId = new Map();
  await Promise.all([...want].map(async (id) => {
    const r = await DB.get("photos", id);
    if (r?.video) Object.assign(r, await DB.get("meta", id));
    if (r && r.small) byId.set(id, { ...r, url: null, turl: null });
  }));
  for (const id of ids) {
    const p = byId.get(id);
    if (!p) continue;
    p.url = p.turl = URL.createObjectURL(p.small);
    S.photos.push(p);
  }
  // ids keep counting from the highest one stored, so a new photo never takes an old step's id
  const keys = (await DB.keys("photos")) || [];
  for (const k of keys) uid = Math.max(uid, parseInt(String(k).slice(1), 10) || 0);
  savedOrder = order;
  if (S.photos.length && S.counts && S.counts.reduce((s, c) => s + c, 0) !== S.photos.length) S.counts = null;
  try {
    const sl = JSON.parse(localStorage.getItem("collage.slots") || "null");
    if (sl && sl.ids === order && sl.slots.length === S.photos.length) S.slots = sl.slots;
  } catch {}
  savedSlots = JSON.stringify(S.slots ? { ids: order, slots: S.slots } : null);
  slotsLoaded = true;
  initHistory(saved, byId);
  // anything stored that neither the collage, a step nor another collage in the library needs any more
  const live = new Set(S.photos.map((p) => p.id)), others = await Library.others();
  for (const d of [...H.past, ...H.future]) for (const p of d.photos) live.add(p.id);
  for (const k of keys) if (!live.has(k) && !others.has(k)) dropMedia(k);
}
const forget = (p) => {
  const { url, turl, hi } = p;
  p.url = p.turl = null;
  if (hi) { p.hi = null; const i = sharp.indexOf(p); if (i >= 0) sharp.splice(i, 1); }
  setTimeout(() => { URL.revokeObjectURL(url); if (turl !== url) URL.revokeObjectURL(turl); if (hi) URL.revokeObjectURL(hi); }, 1000);
};

/* ---------- undo and redo ----------
   The document is the photos (in order, with their crops) and the layout and style settings. After
   every change it settles for a moment, then becomes one step, so a slider drag or a pan is one
   Undo, not fifty; it never settles while a finger or a slider is still moving. Photos that leave
   the collage stay in memory while a step can still bring them back. Like any app, history lasts
   until the page is closed. */
const HISTORY = 80;
const H = { past: [], future: [], cur: null, timer: 0 };
const docNow = () => ({
  photos: S.photos.slice(), crops: S.photos.map((p) => (p.crop ? { ...p.crop } : null)),
  edits: S.photos.map((p) => (p.edit ? { ...p.edit } : null)),
  mode: S.mode, counts: S.counts ? S.counts.slice() : null, variant: S.variant,
  format: S.format, frame: S.frame, gutter: S.gutter, paper: S.paper, look: S.look, contrast: S.contrast, grain: S.grain,
  caption: { ...S.caption }, slots: S.slots ? S.slots.slice() : null, tree: S.tree,
});
const capSig = (c) => (c && c.text ? `${c.seed}:${c.text}` : "");
const docSig = (d) => JSON.stringify([d.photos.map((p) => p.id), d.crops, d.mode, d.counts, d.variant, d.format, d.frame, d.gutter, d.paper, d.look, d.edits || d.photos.map(() => null), d.contrast || 0, d.grain || 0, capSig(d.caption), d.slots || null, d.tree ? d.tree.t : null]);
const docRef = (d) => ({ ...d, photos: undefined, ids: d.photos.map((p) => p.id) });
function saveHistory() {
  if (!H.cur) return;
  const data = JSON.stringify({ past: H.past.map(docRef), future: H.future.map(docRef), cur: docRef(H.cur) });
  try { localStorage.setItem("collage.history", data); }
  catch { // out of room: keep the newest half
    try { localStorage.setItem("collage.history", JSON.stringify({ past: H.past.slice(-20).map(docRef), future: [], cur: docRef(H.cur) })); } catch {}
  }
}
/* After a reload: the saved steps come back, with their photos. A step whose photo is gone, and
   everything beyond it, is dropped. If the last change happened after the history was saved, the
   saved state becomes one more step, so that change can still be undone. */
function initHistory(saved, byId) {
  H.cur = docNow();
  if (!saved || !saved.cur) { saveHistory(); renderHistory(); return; }
  const doc = (r) => {
    const photos = r.ids.map((id) => byId.get(id) || S.photos.find((p) => p.id === id));
    return photos.every(Boolean) ? { ...r, ids: undefined, photos } : null;
  };
  const past = saved.past.map(doc), future = saved.future.map(doc);
  const lastBad = past.lastIndexOf(null), firstBad = future.indexOf(null);
  H.past = past.slice(lastBad + 1);
  H.future = firstBad < 0 ? future : future.slice(0, firstBad);
  const was = doc(saved.cur);
  if (!was || docSig(was) !== docSig(H.cur)) { if (was) H.past.push(was); H.future = []; }
  saveHistory();
  renderHistory();
}
const unsettled = () => app.classList.contains("hands") || stage.classList.contains("live") || !!cap?.writing();
function noteChange() {
  Library.changed(); // its cover is redrawn once things are quiet
  if (!H.cur) return;
  clearTimeout(H.timer);
  H.timer = setTimeout(settle, 400);
}
function settle() {
  clearTimeout(H.timer);
  if (!H.cur) return;
  if (unsettled()) { H.timer = setTimeout(settle, 250); return; }
  const d = docNow();
  if (docSig(d) === docSig(H.cur)) return;
  H.past.push(H.cur);
  H.cur = d;
  const dropped = H.future.splice(0);
  if (H.past.length > HISTORY) dropped.push(...H.past.splice(0, H.past.length - HISTORY));
  dropSteps(dropped);
  saveHistory();
  renderHistory();
}
function resetHistory() {
  clearTimeout(H.timer);
  const old = [...H.past, ...H.future, H.cur].filter(Boolean);
  H.past = []; H.future = []; H.cur = docNow();
  dropSteps(old);
  saveHistory();
  renderHistory();
}
// photos only the dropped steps knew about can go now
function dropSteps(steps) {
  if (!steps.length) return;
  const live = new Set(S.photos);
  for (const d of [...H.past, ...H.future, H.cur]) if (d) for (const p of d.photos) live.add(p);
  const gone = new Set();
  for (const d of steps) for (const p of d.photos) if (!live.has(p) && !gone.has(p)) { gone.add(p); forget(p); dropMedia(p.id); }
}
const canUndo = () => H.cur && (H.past.length > 0 || docSig(docNow()) !== docSig(H.cur));
const canRedo = () => H.cur && H.future.length > 0 && docSig(docNow()) === docSig(H.cur);
function stepHistory(back) {
  settle(); // a change still settling becomes its own step first
  const from = back ? H.past : H.future, to = back ? H.future : H.past;
  if (!from.length) return;
  to.push(H.cur);
  H.cur = from.pop();
  apply(H.cur);
  saveHistory();
  haptic();
}
function apply(d) {
  const before = new Set(S.photos.map((p) => p.id));
  const sameSet = d.photos.length === S.photos.length && d.photos.every((p) => before.has(p.id));
  d.photos.forEach((p, i) => {
    const c = d.crops[i], ed = (d.edits && d.edits[i]) || null;
    const changed = JSON.stringify([p.crop || null, p.edit || null]) !== JSON.stringify([c, ed]);
    p.crop = c ? { ...c } : null;
    p.edit = ed ? { ...ed } : null;
    if (!before.has(p.id)) {
      if (!p.url) { p.url = p.turl = URL.createObjectURL(p.small); }
      saveCrop(p);
    } else if (changed) saveCrop(p);
  });
  S.photos = d.photos.slice();
  Object.assign(S, { mode: d.mode, counts: d.counts ? d.counts.slice() : null, variant: d.variant, format: d.format, frame: d.frame, gutter: d.gutter, paper: d.paper, look: d.look, contrast: d.contrast || 0, grain: d.grain || 0, tree: d.tree || null });
  if (d.caption) S.caption = { ...d.caption };
  S.slots = d.slots ? d.slots.slice() : null;
  if (!sameSet || S.photos.length === 0) S.selected = null;
  if (!REDUCED) morph();
  render();
}
function renderHistory() {
  $("#undoBtn").disabled = !canUndo();
  $("#redoBtn").disabled = !canRedo();
  // with the last photo gone there's no toolbar, so the empty page offers the way back
  $("#emptyUndo").hidden = S.photos.length > 0 || !canUndo();
  $("#emptyRedo").hidden = S.photos.length > 0 || !canRedo();
  $("#emptyHist").hidden = $("#emptyUndo").hidden && $("#emptyRedo").hidden;
}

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
const wantsSharp = (p) => !p.video && p.crop && p.crop.z > 1.4;

/* ---------- layout ---------- */
const SAMPLE = [0.85, 0.5, 0.83, 0.83, 1.5, 1.5, 1, 1.1]; // the empty stage previews the layout with these
let cache = { key: "", res: null };
const aspects = () => (S.photos.length ? S.photos.map((p) => p.a) : SAMPLE);
const ratio = () => FORMATS[S.format];
/* The shapes the layout is built from. Normally the photos' own, so each frame fits its photo. A swap or a
   replace pins the frames as they are (S.slots): the photos trade places and each is cropped to its new
   frame, instead of the whole collage re-laying itself out around the new order. A new layout (adding or
   removing a photo, Layout, Shuffle, rows) lets go of the pin. */
const shapes = () => (S.slots && S.slots.length === S.photos.length ? S.slots : aspects());
const pinFrames = () => { if (S.photos.length && !(S.slots && S.slots.length === S.photos.length)) S.slots = aspects().map((a) => +a.toFixed(4)); };

/* The tree is picked once per set of photos and settings; frame and gutter only re-place it. */
// with a caption the chin is carved out of the photo area; the format stays exact
const chinOpen = () => S.photos.length > 0 && (!!S.caption.text || !!cap?.writing());
function solve() {
  const A = shapes(), ar = ratio(), chin = chinOf(1000, 1000 / ar, chinOpen());
  const key = JSON.stringify([A.map((a) => a.toFixed(3)), ar, S.mode, S.variant, S.mode === "strips" ? S.counts : 0, chin]);
  if (cache.key !== key) cache = { key, res: buildLayout(A, { W: 1000, H: 1000 / ar - chin, frame: S.frame / 100, gutter: S.gutter / 100, mode: S.mode, counts: S.counts, variant: S.variant }) };
  const own = ED.tree(); // a layout made by hand takes the preset's place
  return own ? { ...cache.res, tree: own, custom: true } : cache.res;
}
function cellsAt(W, H) {
  const res = solve(), f = (S.frame / 100) * W, g = (S.gutter / 100) * W;
  if (!res.tree) return [];
  return place(res.tree, { x: f, y: f, w: W - 2 * f, h: H - 2 * f - chinOf(W, H, chinOpen()) }, g, shapes());
}

/* ---------- render ---------- */
const stage = $("#stage"), wrap = $("#stageWrap"), body = $("#sheetBody"), app = $("#app");
const clips = playback($("#playBtn"), haptic, toast);
/* Drag the lines between photos to make the layout your own (layout-edit.mjs). */
const ED = createEditor({
  S, stage, render: () => render(), haptic, select: (id) => select(id), inBody,
  solve: () => solve(), aspects: shapes, ratio, chin: () => chinOf(1000, 1000 / ratio(), chinOpen()), sheet: SHEET, coarse: COARSE, booting: () => document.body.classList.contains("booting"),
  dismissHint, resetBtn: $("#resetLayoutBtn"), shuffleBtn: $("#shuffleBtn"), yours: $("#yours"), yoursField: $("#yoursField"), toast: (...a) => toast(...a),
});

function morph() { stage.classList.add("morph"); clearTimeout(stage._morph); stage._morph = setTimeout(() => stage.classList.remove("morph"), 480); }
function fitStage() {
  const cs = getComputedStyle(wrap);
  const cw = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const ch = wrap.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const ar = ratio();
  let w = Math.max(40, Math.min(cw, ch * ar)), dx = 0, dy = 0;
  // The library button sits in the top-left corner (library.mjs). The collage moves right or down out
  // of its way, into room it has on the other side, and shrinks only by what that doesn't cover;
  // whichever keeps it bigger. Grid centring centres the margin box, so a margin of 2d moves it by d.
  const k = Library.corner(), pl = parseFloat(cs.paddingLeft), pt = parseFloat(cs.paddingTop);
  if (k && pl + (cw - w) / 2 < k[0] && pt + (ch - w / ar) / 2 < k[1]) {
    const right = hasVideo() ? Math.max(0, $("#playBtn").offsetWidth + parseFloat(getComputedStyle($("#playBtn")).marginRight) + 2 - pl) : 0;
    const wx = Math.min(w, pl + cw - k[0] - right), wy = Math.min(w, (pt + ch - k[1]) * ar);
    w = Math.max(40, wx, wy);
    if (wx >= wy) dx = Math.max(0, k[0] - pl - (cw - w) / 2); else dy = Math.max(0, k[1] - pt - (ch - w / ar) / 2);
  }
  stage.style.width = `${Math.floor(w)}px`;
  stage.style.height = `${Math.floor(w / ar)}px`;
  stage.style.margin = dx || dy ? `${Math.ceil(2 * dy)}px 0 0 ${Math.ceil(2 * dx)}px` : "";
}

function render() {
  ED.prune();
  const empty = S.photos.length === 0;
  if (S.selected && !S.photos.some((p) => p.id === S.selected)) S.selected = null;
  if (!S.selected) S.adjust = false;
  if (empty) S.tab = null;
  // the first photos bring the controls in; the collage eases to its new size instead of jumping
  if (app.classList.contains("is-empty") !== empty && !document.body.classList.contains("booting") && !REDUCED) morph();
  app.classList.toggle("is-empty", empty);
  app.classList.toggle("editing", !!S.selected);
  stage.classList.toggle("is-empty", empty);
  stage.classList.toggle("noir", BW.isBW()); // until a photo's developed copy is drawn
  stage.classList.toggle("light", S.paper !== "black");
  stage.classList.toggle("has-sel", !!S.selected);
  stage.style.backgroundColor = PAPERS[S.paper];
  $("#playBtn").hidden = !hasVideo();
  fitStage();

  const W = 1000, H = 1000 / ratio();
  const cells = cellsAt(W, H);
  const keep = new Set();
  let clipsChanged = false;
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
        if (p.video) {
          clips.mount(el, p);
          clipsChanged = true;
        } else {
          const img = new Image();
          img.alt = "";
          img.draggable = false;
          img.decoding = "async";
          img.src = p.hi || p.url;
          el.appendChild(img);
        }
        el.tabIndex = 0; el.setAttribute("role", "button"); // reachable by keyboard and screen reader: Enter selects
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
      el.setAttribute("aria-label", `${p.video ? "Video" : "Photo"} ${c.i + 1}`);
      el.setAttribute("aria-pressed", String(p.id === S.selected));
      placePhoto(el, c.w / c.h);
      if (!el.classList.contains("zooming")) { const t = cropT(p.crop, p.a, c.w / c.h); setT(el, t.z, t.tx, t.ty); }
      const img = el.querySelector("img"), want = p.hi || p.url;
      if (img && img.getAttribute("src") !== want) img.src = want; // already decoded, so it swaps without a blink
    }
  }
  for (const el of $$(".cell", stage)) {
    if (keep.has(el.dataset.id) || el.classList.contains("gone")) continue;
    // A quick Undo can restore the same id before its old cell finishes fading.
    delete el.dataset.id;
    el.inert = true;
    const video = el.querySelector("video");
    if (video) { clips.unmount(video); clipsChanged = true; }
    if (REDUCED || el.classList.contains("skeleton")) { el.remove(); continue; }
    el.classList.add("gone");
    setTimeout(() => el.remove(), 220);
  }
  BW.sync(stage, ratio());
  if (clipsChanged) clips.sync();

  renderControls();
  ED.sync();
  syncSheet();
  cap?.paint();
  writeURL();
  saveOrder();
  saveCaption();
  saveSlots();
  noteChange();
  renderHistory();
}

function renderControls() {
  const n = S.photos.length, res = solve();
  const videos = videoCount();
  $("#exportBtn").disabled = !n;
  $("#exportBtn").title = videos ? "Export video" : "Export image";
  if ($("#sheetBack").classList.contains("on") && $("#sheetBack").dataset.key !== exportKey()) closeSheet();
  if (!busy) $("#issue").textContent = (n ? Library.mediaCount(n, videos) + ", " : "") + S.format;
  setSeg($("#modeSeg"), res.custom ? null : S.mode); // a layout made by hand is none of the presets
  setSeg($("#formatSeg"), S.format);
  setSeg($("#colorSeg"), S.paper);
  setSeg($("#lookSeg"), S.look);
  $("#bwSliders").hidden = !BW.isBW();
  $("#filterSlider").hidden = !BW.isBW();
  $("#adjustBtn").setAttribute("aria-pressed", String(!!S.adjust));
  $("#adjustPane").hidden = !(S.selected && S.adjust);
  setSeg($("#sizeSeg"), String(S.size));

  $("#shuffleBtn").hidden = (res.options || 1) < 2; // nothing to shuffle, no button

  const rf = $("#rowsField");
  rf.hidden = S.mode !== "strips" || n < 2;
  if (!rf.hidden) renderRows(res.counts || [n]);

  // one toolbar: a selected photo swaps the middle and the end for that photo's tools
  const i = S.photos.findIndex((p) => p.id === S.selected);
  swapSet($("#mainSet"), $("#selbar"), i >= 0);
  swapSet($("#exportBtn"), $("#doneBtn"), i >= 0);
  if (i >= 0) {
    const kind = S.photos[i].video ? "video" : "photo";
    for (const action of ["Adjust", "Replace", "Remove"]) {
      const b = $("#" + action.toLowerCase() + "Btn");
      b.title = action + " " + kind;
      b.setAttribute("aria-label", b.title);
    }
    $("#adjustPane").setAttribute("aria-label", "Adjust " + kind);
    $("#fitBtn").title = "Show the whole " + kind + " again";
    $("#fitBtn").disabled = isFit(S.photos[i].crop);
  }
  setSeg($("#tabs"), S.tab);
  syncSliders();
  checkTip();
  fitCap();
}
const capText = () => (cap?.writing() ? cap.draft() : S.caption.text);
// The Caption row beside Paper is narrow on a small phone: the hand shrinks to fit (not below 16px),
// then the placeholder gets shorter; a long caption ends in an ellipsis.
function fitCap() {
  const cv = $("#captionVal"), text = capText() || "Write something";
  cv.classList.toggle("empty", !capText());
  cv.style.fontSize = "";
  cv.textContent = text;
  const w = cv.clientWidth;
  if (!w || cv.scrollWidth <= w) return;
  const base = parseFloat(getComputedStyle(cv).fontSize);
  cv.style.fontSize = `${Math.max(16, Math.floor(base * w / cv.scrollWidth))}px`;
  if (!capText() && cv.scrollWidth > w) cv.textContent = "Write…";
}

function swapSet(a, b, toB) {
  a.classList.toggle("off", toB); a.inert = toB;
  b.classList.toggle("off", !toB); b.inert = !toB;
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
  const n = counts.reduce((s, c) => s + c, 0);
  $("#addRowBtn").disabled = Math.max(...counts) < 2 || (counts.length > 1 && 2 * (counts.length + 1) - 1 > n); // more rows would leave single photos stretched across
  $("#lessRowBtn").disabled = counts.length < 2;
  requestAnimationFrame(fadeRows);
}
// On a phone the rows sit on one line and scroll sideways; a soft edge says there are more that way.
function fadeRows() {
  const r = $("#rows"), w = r.scrollWidth - r.clientWidth;
  r.classList.toggle("more-r", w > 1 && r.scrollLeft < w - 1);
  r.classList.toggle("more-l", w > 1 && r.scrollLeft > 1);
}
$("#rows").addEventListener("scroll", fadeRows, { passive: true });
addEventListener("resize", fadeRows);

/* ---------- the phone sheet: one pane at a time, opened by height so the collage resizes with it ---------- */
let shown = null;
function syncSheet() {
  requestAnimationFrame(() => { fadeRows(); fitCap(); });
  const panes = $$(".pane", body);
  if (!SHEET.matches) {
    body.style.height = "";
    for (const p of panes) p.classList.remove("on", "enter");
    shown = null;
    return;
  }
  const tab = S.selected ? (S.adjust ? "adjust" : null) : S.tab;
  if (tab) {
    let pane = null;
    for (const p of panes) { const on = p.dataset.pane === tab; p.classList.toggle("on", on); if (on) pane = p; }
    if (shown !== tab && !REDUCED) { pane.classList.remove("enter"); void pane.offsetWidth; pane.classList.add("enter"); }
    for (const s of $$(".seg", pane)) setSeg(s, s.querySelector("button[aria-pressed='true']")?.dataset.v ?? null); // controls drawn while hidden
    // the collage keeps most of the screen; a taller pane scrolls inside the sheet
    const cap = Math.round(innerHeight * 0.4), h = pane.offsetHeight;
    body.classList.toggle("capped", h > cap);
    body.style.height = `${Math.min(h, cap)}px`;
    // the Layout pane is laid out from the toolbar up, so when it has to scroll it opens (and stays) at the
    // bottom: Layout, Shuffle and Format are under the thumb, and Photos per row is a scroll up
    if (h > cap && tab === "layout" && (shown !== tab || body._atBottom !== false)) body.scrollTop = body.scrollHeight;
    else if (tab !== "layout" && shown !== tab) body.scrollTop = 0; // other panes read top-down: open at their top
  } else {
    body.style.height = "0px"; // the last pane stays drawn while it closes; transitionend hides it
  }
  shown = tab;
}
body.addEventListener("scroll", () => { body._atBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 4; }, { passive: true });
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
    const words = el.dataset.words ? el.dataset.words.split(",") : null; // a slider of named stops
    if (COARSE || words) { input.readOnly = true; input.tabIndex = -1; }
    const fmt = (v) => (words ? words[Math.round(v)] || "" : step >= 1 ? `${min < 0 && v > 0 ? "+" : ""}${Math.round(v)}` : step < 0.1 ? v.toFixed(2) : v.toFixed(1));
    const snap = (v) => clamp(+(Math.round(v / step) * step).toFixed(4), min, max);
    let x = 0, id = null, x0 = 0, s0 = 0, w = 1, dragging = false, dragged = false, bucket = null, edge = null, lastUp = 0;
    const paint = () => {
      const z0 = min < 0 ? -min / (max - min) : 0; // a signed slider fills from its zero
      fill.style.clipPath = `inset(0 ${((1 - Math.max(x, z0)) * 100).toFixed(2)}% 0 ${(Math.min(x, z0) * 100).toFixed(2)}%)`;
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
      const bk = words || (min < 0 && !v) ? v : Math.round(v / (step * (step < 0.1 ? 5 : 2))), atEdge = nx === 0 ? 0 : nx === 1 ? 1 : null;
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
      // double-tap goes back to the default
      const now = performance.now(), def = BW.resetValue(key);
      if (!dragging && e.type === "pointerup" && def !== undefined) {
        if (now - lastUp < 320) { lastUp = 0; input.blur(); haptic(true); set(def); } else lastUp = now;
      }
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

/* ---------- getting photos and videos in ---------- */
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
const isMedia = (f) => /^image\//i.test(f.type) || isHeic(f) || isVideo(f) ||
  ((!f.type || f.type === "application/octet-stream") && /\.(png|jpe?g|gif|webp|avif|bmp)$/i.test(f.name));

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
const dims = (src) => ({ w: src.videoWidth || src.naturalWidth || src.width, h: src.videoHeight || src.naturalHeight || src.height });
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

async function readPhoto(file) {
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
  return { blob, small, a: w / h };
}

async function prepare(file) {
  const video = isVideo(file);
  const media = video ? { blob: file, ...await readVideo(file, shrink) } : await readPhoto(file);
  const url = URL.createObjectURL(media.small);
  // Two tabs may have read the same highest ID before either finishes decoding.
  const p = { id: `p${++uid}-${tabId}`, ...media, video, thumb: null, name: file.name || "", url, turl: url };
  const saved = DB.put("photos", p.id, record(p));
  if (video && !(await saved)) toast("This video couldn't be saved. Keep this collage open.", 5000);
  return p;
}

let busy = 0;
let generation = 0;
const importTarget = () => `${generation}:${Library.currentId()}`;
function discardImport(p) { forget(p); dropMedia(p.id); }
const switched = "Import stopped because the open collage changed.";
function progress(done, total) {
  const bar = $("#progress");
  if (total) { bar.classList.add("on"); bar.style.transform = `scaleX(${done / total})`; if (busy) $("#issue").textContent = `Adding ${done} of ${total}`; }
  else { bar.classList.remove("on"); setTimeout(() => { if (!busy) bar.style.transform = "scaleX(0)"; }, 300); }
}
async function addFiles(list, onFailure) {
  const target = importTarget();
  const files = Array.from(list).filter(isMedia);
  if (!files.length) { if (list.length) toast("Choose photos or videos"); return; }
  const room = MAX_PHOTOS - S.photos.length;
  if (room <= 0) { toast(`Up to ${MAX_PHOTOS} photos and videos`); return; }
  if (files.length > room) toast(`Added the first ${room}. ${MAX_PHOTOS} is the most.`);
  const todo = files.slice(0, room);
  busy++;
  const out = new Array(todo.length);
  let done = 0, failed = 0, next = 0;
  progress(0, todo.length);
  const worker = async () => {
    while (next < todo.length && target === importTarget()) {
      const j = next++;
      try { out[j] = await prepare(todo[j]); } catch { failed++; onFailure?.(todo[j]); }
      progress(++done, todo.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(COARSE ? 2 : 3, todo.length) }, worker));
  busy--;
  if (!busy) progress(0, 0);
  const added = out.filter(Boolean);
  if (target !== importTarget()) {
    added.forEach(discardImport);
    toast(switched);
    return 0;
  }
  // A second picker or paste may have used the last slots while we decoded.
  const excess = added.splice(Math.max(0, MAX_PHOTOS - S.photos.length));
  if (excess.length) {
    excess.forEach(discardImport);
    toast(`Up to ${MAX_PHOTOS} photos and videos`);
  }
  if (failed) toast(`${failed} file${failed === 1 ? "" : "s"} couldn't be read`);
  if (added.length) {
    S.photos.push(...added);
    resetStructure();
    haptic();
    if (added.some((p) => p.video)) once("collage.hint.video", "Videos loop on mute. Export saves a video.");
    else if (S.photos.length > 1) COARSE ? once("collage.hint.hold", "Tap to edit. Hold and drag to swap.") : once("collage.hint.swap", "Click to edit. Drag onto another to swap.");
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  render();
  return added.length;
}

async function replacePhoto(id, file) {
  if (!file) return;
  if (!isMedia(file)) { toast("Choose a photo or video"); return; }
  const target = importTarget();
  busy++;
  progress(0, 1);
  let p;
  try { p = await prepare(file); } catch { toast(isVideo(file) ? "That video couldn't be played" : "That photo couldn't be read"); }
  busy--;
  if (!busy) progress(0, 0);
  if (target !== importTarget()) {
    if (p) discardImport(p);
    toast(switched);
    return;
  }
  const i = S.photos.findIndex((q) => q.id === id);
  if (!p || i < 0) {
    if (p) discardImport(p);
    render(); return;
  }
  pinFrames(); // the new photo takes the old one's frame; nothing else moves
  S.photos.splice(i, 1, p);
  // the old photo stays stored while Undo can bring it back
  S.selected = p.id;
  haptic();
  render();
}

/* Swap two photos (a drop, Alt + arrow, or an agent): the frames are pinned, so only the photos change
   frames; they change at once and come up from dim, instead of flying across the collage. */
function swapAt(a, b) {
  if (a < 0 || b < 0 || a === b) return;
  pinFrames();
  [S.photos[a], S.photos[b]] = [S.photos[b], S.photos[a]];
  stage.classList.add("swapping");
  haptic(true);
  render();
  stage.getBoundingClientRect();
  requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove("swapping")));
  if (REDUCED) return;
  for (const p of [S.photos[a], S.photos[b]]) {
    const el = stage.querySelector(`.cell[data-id="${p.id}"]`);
    if (!el) continue;
    el.classList.remove("arrive"); el.getBoundingClientRect(); el.classList.add("arrive");
    el.addEventListener("animationend", () => el.classList.remove("arrive"), { once: true });
  }
}

function resetStructure() {
  // a new set of photos gets a fresh layout; hand-set rows only survive if they still add up
  const n = S.photos.length;
  if (S.counts && S.counts.reduce((s, c) => s + c, 0) !== n) S.counts = null;
  S.variant = 0;
  S.slots = null;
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
  S.photos.splice(i, 1);
  // it stays stored while Undo can bring it back
  if (S.selected === id) S.selected = null;
  resetStructure();
  haptic(true);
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
const tCrop = (z, tx, ty, wc, hc) => ({ z: +z.toFixed(4), fx: +(0.5 - tx / (z * wc)).toFixed(5), fy: +(0.5 - ty / (z * hc)).toFixed(5) });
const isFit = (crop) => !crop || (Math.abs(crop.z - 1) < 0.005 && Math.abs(crop.fx - 0.5) < 0.002 && Math.abs(crop.fy - 0.5) < 0.002);
/* The whole photo sits behind its cell, at its covering size (wc by hc cells) and centred; the cell
   crops it. Moving it shows another part of the photo, never paper. (object-fit: cover would crop the
   photo to the cell first, and then moving it would only slide that crop around.) tx and ty are in
   cells; translate() takes percentages of the photo's own box, hence the division. */
function placePhoto(el, ca) {
  const p = S.photos.find((q) => q.id === el.dataset.id), img = el.querySelector("img, video");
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
  el.querySelector("img, video").style.transform = `translate(${((tx / wc) * 100).toFixed(3)}%, ${((ty / hc) * 100).toFixed(3)}%) scale(${z.toFixed(4)})`;
};
// Don't write an entire movie back to storage on every tick of an adjustment.
function saveCrop(p) {
  if (p.video) DB.put("meta", p.id, { crop: p.crop || null, edit: p.edit || null });
  else DB.put("photos", p.id, record(p));
}
function dropMedia(id) { DB.del("photos", id); DB.del("meta", id); }
/* Where the picture is on screen right now, mid-animation included, so a finger can catch it. */
function shownT(el) {
  const img = el.querySelector("img, video");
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
   Collage, one finger: tap selects, double tap zooms in (or back out). Drag a photo to move it inside
   its frame (it gets selected), and flick it to let it glide. Hold a photo still for a moment and it lifts:
   then drag it onto another to swap them, like reordering on the Home Screen. With a mouse, drag an
   unselected photo to swap and the selected one to move it in its frame. Two fingers anywhere on the collage pinch-zoom the photo between them (and select it).
   With a mouse or trackpad: scroll or pinch over a photo to zoom it.
   Photos strip: swipe scrolls, hold then drag to swap. */
const HOLD = 350; // ms a finger stays still (within 8px) before the photo lifts
function bindGestures() {
  // hands on a photo; only a lifted photo (carried to swap) clears the toolbar out of the way
  const hands = (on, lift = false) => { app.classList.toggle("hands", on); app.classList.toggle("lifting", on && lift); };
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
  const moveGhost = (x, y) => { st.ghost.style.transform = `translate(${x - st.gw / 2}px, ${y - st.gh / 2 - st.lift}px) rotate(-2deg)`; };
  // the ghost settles into a frame: it grows into the rect and fades, showing the photo already there
  const land = (g, r) => {
    if (REDUCED) { g.remove(); return; }
    g.style.animation = "none";
    g.style.transition = "transform .26s var(--ease-drawer), width .26s var(--ease-drawer), height .26s var(--ease-drawer), box-shadow .2s var(--ease), opacity .14s linear .14s";
    g.getBoundingClientRect();
    Object.assign(g.style, { width: `${r.width}px`, height: `${r.height}px`, transform: `translate(${r.left}px, ${r.top}px)`, opacity: "0", boxShadow: "none" });
    setTimeout(() => g.remove(), 340);
  };
  const unpress = () => st && st.el.classList.remove("pressing", "holding");

  const startDrag = () => {
    st.mode = "drag";
    hands(true, true);
    clearTimeout(st.timer);
    unpress();
    try { st.el.setPointerCapture(st.pid); } catch {}
    const p = S.photos.find((q) => q.id === st.id);
    const g = document.createElement("div");
    g.className = `ghost${BW.isBW() ? " noir" : ""}`;
    g.innerHTML = `<img alt="" src="${p.turl}">`;
    // lifted in its own shape, like an icon on the Home Screen, at 120px on its long side
    const r = st.el.getBoundingClientRect(), k = 120 / Math.max(r.width, r.height, 1);
    st.gw = Math.round(r.width * k); st.gh = Math.round(r.height * k);
    g.style.width = `${st.gw}px`; g.style.height = `${st.gh}px`;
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
  // Dropping: the frames don't move. The two photos change frames at once, without flying across the
  // collage (that showed paper and crossed photos); the ghost lands in its new frame and both photos come
  // up from the dimmed lift. Let go anywhere else and the ghost goes back where it came from.
  const endDrag = (drop) => {
    const t = drop ? findTarget(st.x, st.y - st.lift) : null;
    const g = st.ghost, home = st.el.getBoundingClientRect();
    for (const el of marked()) el.classList.remove("target");
    if (t) {
      const to = t.getBoundingClientRect(), other = t.dataset.id;
      for (const el of $$(".lifted")) el.classList.remove("lifted");
      hands(false); // the finger is off: the developed copies redraw at their new sizes now, not after a pause
      swapAt(S.photos.findIndex((p) => p.id === st.id), S.photos.findIndex((p) => p.id === other));
      land(g, to);
    } else {
      for (const el of $$(".lifted")) el.classList.remove("lifted");
      land(g, home);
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
      cancelDrag(); clearTimeout(st.timer); unpress(); BW.compare(st.el, false);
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
    else if (touch) el.classList.add("pressing");
    // On touch a drag moves the photo in its frame (or scrolls the strip), and holding still picks it up to swap.
    // While the selected photo is being adjusted, holding it shows its original instead, like Photos' editor.
    if (!st.caught && !st.thumb && el.dataset.id === S.selected && S.adjust && BW.active()) st.timer = setTimeout(() => {
      if (!st || st.mode !== "pending" || st.el !== el) return;
      st.mode = "compare"; lastTap = null; unpress(); BW.compare(el, true); haptic();
    }, HOLD);
    else if (touch) { el.classList.add("holding"); st.timer = setTimeout(() => st && st.mode === "pending" && startDrag(), HOLD); }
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
    if (st.mode === "compare") { if (Math.hypot(st.x - st.x0, st.y - st.y0) < 8) return; BW.compare(st.el, false); st.mode = "pending"; }
    if (st.mode === "pending") {
      const d = Math.hypot(st.x - st.x0, st.y - st.y0);
      if (d < (st.touch ? 8 : 5)) return;
      clearTimeout(st.timer);
      if (st.touch && st.thumb) { unpress(); st = null; return; } // it's a scroll
      lastTap = null;
      if (st.touch && !st.thumb && st.id !== S.selected) { S.selected = st.id; hint(); render(); } // a drag picks the photo it moves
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
    if (s.mode === "compare") BW.compare(s.el, false);
    else if (s.mode === "pending") { if (!cancel && !s.caught) tap(s); }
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
    // a mouse notch with ctrl held is ~100px; cap each step so one notch is a nudge, not a jump to 5x
    const dy = clamp(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, -40, 40);
    const k = Math.exp(-dy * (e.ctrlKey ? 0.006 : 0.0025));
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

/* Tips: each shows once, the first time it would help, as a small note out of the way of what it's
   about, and only while it still applies: it goes as soon as its moment passes, or at the next touch.
   A tip whose moment passes before it shows (or that another tip replaces first) still counts as
   unseen, so it can come later when it helps. */
const inLibrary = () => document.body.classList.contains("in-library");
const TIP_WHEN = {
  "collage.hint.video": () => hasVideo() && !app.inert && !S.selected,
  "collage.hint.hold": () => S.photos.length > 1 && !S.selected && !app.inert,
  "collage.hint.swap": () => S.photos.length > 1 && !S.selected && !app.inert,
  "collage.hint": () => !!S.selected && !app.inert,
  "collage.hint.lines": () => SHEET.matches && S.tab === "layout" && !S.selected && S.photos.length > 1 && !app.inert,
  "collage.hint.compare": () => S.adjust && !!S.selected && !app.inert,
  "collage.hint.libhold": () => inLibrary() && !$$(".sheet-back.on").length,
};
let tipUp = null, tipTimer = 0, tipWatch = 0;
function once(key, msg) {
  try { if (localStorage.getItem(key)) return; } catch { return; }
  dropTip();
  try { localStorage.setItem(key, "1"); } catch { return; }
  const when = TIP_WHEN[key] || (() => true);
  tipUp = { key, when, waiting: true, until: 0 };
  tipTimer = setTimeout(() => {
    if (!when()) return dropTip();
    Object.assign(tipUp, { waiting: false, at: Date.now(), until: Date.now() + 5000 });
    const t = $("#tip");
    t.textContent = msg;
    placeTip();
    t.classList.add("on");
  }, 400);
  tipWatch = setInterval(checkTip, 200);
}
function dropTip() {
  if (!tipUp) return;
  clearTimeout(tipTimer); clearInterval(tipWatch);
  if (tipUp.waiting) { try { localStorage.removeItem(tipUp.key); } catch {} }
  $("#tip").classList.remove("on");
  tipUp = null;
}
function checkTip() {
  if (!tipUp) return;
  if (!tipUp.when() || (!tipUp.waiting && Date.now() > tipUp.until)) dropTip();
  else if (!tipUp.waiting) placeTip();
}
function dismissHint(name) { if (tipUp?.key === `collage.hint.${name}`) dropTip(); }
// a phone: in the row of the ‹ button, above the collage; the library: at the bottom; beside a sidebar:
// over the top of the collage. Never wider than the collage.
function placeTip() {
  const t = $("#tip"), st = $("#stage").getBoundingClientRect();
  let left = innerWidth / 2, top, max = Math.min(320, innerWidth - 32);
  t.classList.toggle("low", inLibrary());
  if (inLibrary()) top = NaN;
  else if (SHEET.matches) {
    const b = $("#libBtn").getBoundingClientRect();
    max = Math.min(max, innerWidth - 2 * ((b.width ? b.right : 8) + 8));
    t.style.maxWidth = `${Math.round(max)}px`;
    top = b.height ? b.top + b.height / 2 - t.offsetHeight / 2 : 8;
    if (top + t.offsetHeight > st.top - 2) [left, top, max] = overCollage(t, st); // the collage reaches up to the ‹ row (a pane is open, or 9:16)
  } else [left, top, max] = overCollage(t, st);
  Object.assign(t.style, { left: `${Math.round(left)}px`, top: isNaN(top) ? "" : `${Math.round(Math.max(4, top))}px`, maxWidth: `${Math.round(max)}px` });
}
// inside the collage's top edge, or its bottom edge if the top would cover the selected photo; never wider
function overCollage(t, st) {
  const max = Math.min(320, st.width - 16);
  t.style.maxWidth = `${Math.round(max)}px`;
  const h = t.offsetHeight, up = st.top + 8, down = st.bottom - 8 - h;
  const sel = S.selected && stage.querySelector(`.cell[data-id="${S.selected}"]`)?.getBoundingClientRect();
  const over = (y) => !!sel && y < sel.bottom && y + h > sel.top;
  return [st.left + st.width / 2, over(up) && !over(down) ? down : up, max];
}
document.addEventListener("pointerdown", () => { if (tipUp && !tipUp.waiting && Date.now() - tipUp.at > 300) dropTip(); }, true);
const hint = () => once("collage.hint", COARSE ? "Pinch to zoom. Drag to reposition." : "Scroll to zoom. Drag to reposition.");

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
  while (!src.videoWidth && sw > w * 2 && sh > h * 2) {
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
function canShare(file) {
  try { return !!navigator.canShare?.({ files: [file] }); }
  catch { return false; }
}
const shareImage = canShare(new File(["x"], "collage.jpg", { type: "image/jpeg" }));
const shareMovie = canShare(new File(["x"], "collage.mp4", { type: "video/mp4" }));

function exportSize(width) {
  const ar = ratio();
  if (hasVideo()) {
    const w = width || movieWidth;
    return [w, 2 * Math.round(w / ar / 2)];
  }
  let W = width || S.size, H = Math.round(W / ar);
  if (W * H > MAX_PIXELS) { W = Math.floor(Math.sqrt(MAX_PIXELS * ar)); H = Math.round(W / ar); }
  return [W, H];
}
const exportKey = () => JSON.stringify([solve() && cache.key, S.tree && S.tree.t, S.photos.map((p) => [p.id, p.crop]), S.frame, S.gutter, S.paper, BW.exportKeyPart(), exportSize(), capSig(S.caption)]);
const capSpec = () => ({ text: S.caption.text, seed: S.caption.seed, paper: S.paper, frame: S.frame, ratio: ratio(), photos: S.photos.length, bw: BW.isBW() }); // bw: emoji go grey too
function cellRects(W, H) {
  return cellsAt(W, H)
    .map((c) => ({ i: c.i, x0: Math.round(c.x), y0: Math.round(c.y), x1: Math.round(c.x + c.w), y1: Math.round(c.y + c.h) }))
    .filter((r) => r.x1 > r.x0 && r.y1 > r.y0);
}
const toBlob = (c, q) => new Promise((r) => c.toBlob(r, "image/jpeg", q));
// the browser's JPEG says 72 dpi (or nothing); mark it 300 dpi like the big exports, for print
async function at300(blob) {
  if (!blob) return blob;
  const b = new Uint8Array(await blob.arrayBuffer());
  // JFIF APP0 right after SOI: units at 13, X and Y density at 14 and 16
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff && b[3] === 0xe0 && b[6] === 0x4a && b[7] === 0x46 && b[8] === 0x49 && b[9] === 0x46) {
    b[13] = 1; b[14] = 300 >> 8; b[15] = 300 & 255; b[16] = 300 >> 8; b[17] = 300 & 255;
    return new Blob([b], { type: "image/jpeg" });
  }
  return blob;
}
async function decodeFull(p) {
  if (p.video) throw new Error("Cannot decode a video as a photo.");
  try { return await decode(p.blob); }
  catch { return await decode(p.small); } // an original too big to decode falls back to the working copy
}

/* The quick preview: the working copies already decoded on screen, 1400px on the long edge (the
   library's covers are smaller ones). */
async function preview(edge = 1400, q = 0.9) {
  const ar = ratio(), W = ar >= 1 ? edge : Math.round(edge * ar), H = Math.round(W / ar);
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: BW.active() });
  ctx.fillStyle = PAPERS[S.paper];
  ctx.fillRect(0, 0, W, H);
  for (const r of cellRects(W, H)) {
    const p = S.photos[r.i];
    // The library keeps a still cover even when the editor is playing.
    const img = p.video ? new Image() : stage.querySelector(`.cell[data-id="${p.id}"] img`);
    if (!img) continue;
    if (p.video) img.src = p.url;
    if (!img.naturalWidth) { try { await img.decode(); } catch { continue; } }
    drawCover(ctx, img, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, p.crop);
    BW.paintRect(ctx, r.x0, r.y0, r.x1, r.y1, p, W);
  }
  drawCaption(ctx, W, H, capSpec());
  const blob = await toBlob(c, q);
  c.width = c.height = 0;
  return URL.createObjectURL(blob);
}

/* Up to CANVAS_MAX: one canvas, the browser's own encoder. */
async function renderOne(W, H, job) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  try {
    const ctx = c.getContext("2d", { willReadFrequently: BW.active() });
    ctx.fillStyle = PAPERS[S.paper];
    ctx.fillRect(0, 0, W, H);
    const rects = cellRects(W, H);
    let k = 0;
    for (const r of rects) {
      const src = await decodeFull(S.photos[r.i]);
      if (job.off) { release(src); throw CANCEL; }
      drawCover(ctx, src, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, S.photos[r.i].crop);
      release(src);
      BW.paintRect(ctx, r.x0, r.y0, r.x1, r.y1, S.photos[r.i], W);
      job.tick(++k / (rects.length + 1));
    }
    drawCaption(ctx, W, H, capSpec());
    const blob = await toBlob(c, 0.92);
    if (!blob) throw new Error("toBlob");
    return at300(blob);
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
  const worker = new Worker("/collage/jpeg.worker.js?v=8");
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
  worker.postMessage({ type: "start", W, H, quality: 92, dev: BW.active() ? BW.forWorker(W) : null });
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
        mono.push([r.x0, Math.max(0, r.y0 - y), r.x1, Math.min(h, r.y1 - y), r.i]); // developed in the worker
      }
      // the caption, where this strip crosses the chin: the same drawing, shifted up by the strip's top
      if (S.caption.text && y + h > H - bandOf(W, H, S.frame, true)) { ctx.save(); ctx.translate(0, -y); drawCaption(ctx, W, H, capSpec()); ctx.restore(); }
      for (const [r, t] of tex) if (r.y1 <= y + h) { t.width = t.height = 0; tex.delete(r); } // done with that photo
      const data = ctx.getImageData(0, 0, W, h);
      while (inflight >= 2 && !fail && !job.off) await new Promise((res) => { wake = res; });
      if (fail) throw fail;
      if (job.off) throw CANCEL;
      worker.postMessage({ type: "strip", buffer: data.data.buffer, h, y, rects: mono }, [data.data.buffer]);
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

/* Stills, paper and the caption are drawn once. Only the clips change
   between frames. The native players in the editor keep their playheads. */
async function renderMovie(W, H, job) {
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: BW.active() });
  const look = BW.movieLook(W, H);
  try {
    ctx.fillStyle = PAPERS[S.paper];
    ctx.fillRect(0, 0, W, H);
    const moving = [];
    for (const { i, x0, y0, x1, y1 } of cellRects(W, H)) {
      job.signal.throwIfAborted();
      const p = S.photos[i], rect = [x0, y0, x1 - x0, y1 - y0];
      if (p.video) { moving.push({ i, rect, crop: p.crop, file: p.blob }); continue; }
      const src = await decodeFull(p);
      try { drawCover(ctx, src, ...rect, p.crop); } finally { release(src); }
      look.paint(ctx, i, ...rect);
    }
    drawCaption(ctx, W, H, capSpec());
    const { makeMovie } = await import("./movie.mjs?v=2");
    return await makeMovie(canvas, moving.map((m) => m.file), (videos) => {
      moving.forEach(({ i, rect, crop }, k) => {
        drawCover(ctx, videos[k], ...rect, crop);
        look.paint(ctx, i, ...rect);
      });
    }, job);
  } finally { look.release(); canvas.width = canvas.height = 0; }
}
function renderFile(W, H, job) {
  if (hasVideo()) return renderMovie(W, H, job);
  return W * H <= CANVAS_MAX ? renderOne(W, H, job) : renderStrips(W, H, job);
}
function exportJob(tick = () => {}) {
  const controller = new AbortController();
  return { off: false, worker: null, controller, signal: controller.signal, tick };
}
function filename(blob) {
  const d = new Date(), pad = (v) => String(v).padStart(2, "0");
  const ext = blob.type === "video/mp4" ? "mp4" : blob.type === "video/webm" ? "webm" : "jpg";
  return `collage-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.${ext}`;
}

let lastExport = null, job = null, previewURL = null;
function cancelJob() {
  if (!job) return;
  job.off = true;
  job.controller.abort();
  job.worker?.terminate();
  job = null;
}

/* Export: the sheet comes up at once; the file follows. */
async function exportCollage() {
  if (!S.photos.length || busy) return;
  if (!$("#sheetBack").hidden || asking || inLibrary()) return;
  if (S.caption.text) { try { await handReady(); } catch { toast("Couldn't load the handwriting. Try again."); return; } }
  const back = $("#sheetBack");
  haptic();
  const key = exportKey(), url = await preview();
  if (!back.hidden || key !== exportKey()) { URL.revokeObjectURL(url); return; }
  if (previewURL) URL.revokeObjectURL(previewURL);
  previewURL = url;
  const img = $("#sheetImg");
  img.src = url;
  await img.decode().catch(() => {}); // the sheet rises at its full height, not growing as the preview arrives
  if (url !== previewURL || !back.hidden || busy || asking || inLibrary() || key !== exportKey()) return;
  back.dataset.key = key;
  $("#sheet").classList.toggle("movie", hasVideo());
  $("#sizeSeg").hidden = hasVideo();
  $("#movieSizeSeg").hidden = !hasVideo();
  showBack(back);
  clips.sync();
  setSeg($("#movieSizeSeg"), String(movieWidth));
  setSeg($("#sizeSeg"), String(S.size)); // measured once the sheet is on screen
  if (!COARSE) setTimeout(() => $("#sheetClose").focus({ preventScroll: true }), 50);
  // the heavy drawing starts once the sheet has risen, so the slide never stutters
  if (!(lastExport && lastExport.key === exportKey())) {
    sheetState("busy");
    clearTimeout(back._prep);
    back._prep = setTimeout(() => { if (!back.hidden && app.inert) prepareFile(); }, REDUCED ? 0 : 400);
    return;
  }
  prepareFile();
}

function moviePreview(url) {
  const v = $("#sheetVideo");
  v.hidden = !url;
  $("#sheetImg").hidden = !!url;
  if (url) {
    v.style.aspectRatio = String(ratio());
    v.poster = $("#sheetImg").src;
    v.muted = true;
    v.src = url;
    v.play().catch(() => {}); // native controls remain available
  } else if (v.hasAttribute("src")) {
    v.pause();
    v.removeAttribute("src");
    v.removeAttribute("poster");
    v.load();
  }
}
function sheetState(state, error) {
  const share = $("#shareBtn"), dl = $("#downloadBtn"), [W, H] = exportSize();
  const ready = state === "ready", movie = hasVideo();
  const sharing = ready ? canShare(lastExport.file) : movie ? shareMovie : shareImage;
  share.hidden = !sharing;
  dl.classList.toggle("quiet", sharing);
  share.disabled = !ready;
  dl.classList.toggle("off", !ready);
  dl.setAttribute("aria-disabled", String(!ready));
  if (ready) { dl.href = lastExport.url; dl.download = lastExport.name; } else dl.removeAttribute("href");
  share.textContent = "Save or share";
  dl.textContent = "Download";
  moviePreview(ready && movie ? lastExport.url : null);
  const duration = Math.ceil(movieDuration() - 0.001);
  const length = duration ? ` · ${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, "0")}` : "";
  const info = movie ? `${length}\nMuted` : "";
  const bytes = ready ? lastExport.blob.size : 0;
  const size = !bytes ? "" : bytes < 100000 ? ` · ${Math.ceil(bytes / 1000)} KB` : ` · ${(bytes / 1e6).toFixed(1)} MB`;
  const videoError = error?.name === "NotSupportedError" ? "This browser can’t export video."
    : W === 1080 ? "Try 720 or a different browser." : "Try fewer clips or a different browser.";
  $("#sheetMeta").textContent = state === "failed"
    ? movie ? videoError : "Too big for this device. Try 4K."
    : `${W} × ${H}${info}${size}`;
  $("#sheetTitle").textContent = state === "busy" ? (movie ? "Making your video." : "One moment.")
    : state === "failed" ? (movie ? "Couldn’t make the video." : "Too big.")
    : movie ? `${lastExport.blob.type === "video/mp4" ? "MP4" : "WebM"} ready.` : "Ready.";
  $("#sheet").classList.toggle("busy", state === "busy");
  if (state === "busy") exportProgress(0);
}
function exportProgress(f) {
  const primary = $("#shareBtn").hidden ? $("#downloadBtn") : $("#shareBtn");
  primary.textContent = `Preparing ${Math.round(f * 100)}%`;
  $("#sheetBar").style.transform = `scaleX(${f})`;
}

function prepareFile() {
  clearTimeout($("#sheetBack")._prep);
  const key = exportKey();
  $("#sheetBack").dataset.key = key;
  if (lastExport && lastExport.key === key) { cancelJob(); sheetState("ready"); return; } // nothing changed since the last one
  cancelJob();
  const [W, H] = exportSize();
  const j = exportJob((f) => { if (job === j) exportProgress(f); });
  job = j;
  sheetState("busy");
  renderFile(W, H, j).then((blob) => {
    if (j.off) return;
    job = null;
    const name = filename(blob);
    if (lastExport) URL.revokeObjectURL(lastExport.url);
    lastExport = { key, blob, name, W, H, url: URL.createObjectURL(blob), file: new File([blob], name, { type: blob.type }) };
    sheetState("ready");
    haptic(true);
  }).catch((err) => {
    if (j.off || err === CANCEL) return;
    job = null;
    console.error(err);
    sheetState("failed", err);
  });
}

function closeSheet() {
  cancelJob();
  clearTimeout($("#sheetBack")._prep);
  $("#sheetVideo").pause();
  hideBack($("#sheetBack"));
  if (!COARSE) (stage.querySelector(".cell[aria-pressed=true]") || $("#exportBtn")).focus({ preventScroll: true });
}
function showBack(back) {
  clearTimeout(back._hide);
  document.body.classList.add("pushed");
  clearTimeout(toastTimer); $("#toast").classList.remove("on");
  checkTip();
  back.hidden = false;
  modal(back);
  // With reduced motion the export can start on the next task, before a frame.
  if (REDUCED) back.classList.add("on");
  else requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!back.hidden && app.inert) back.classList.add("on");
  }));
}
// a sheet is modal: what's behind it (the app, or the sheet under it) can't take focus or a Tab
function modal(top) {
  app.inert = !!top;
  for (const b of $$(".sheet-back")) b.inert = !!top && b !== top;
}
function hideBack(back) {
  back.classList.remove("on");
  modal($$(".sheet-back.on").at(-1) || null);
  if ($$(".sheet-back.on").length === 0) document.body.classList.remove("pushed");
  back._hide = setTimeout(() => {
    back.hidden = true;
    if (back === $("#sheetBack")) { moviePreview(null); clips.sync(); }
  }, REDUCED ? 0 : 420);
}

/* Asking first (deleting a collage, library.mjs) happens in a sheet of the app's own. */
let asking = null;
function ask(t) {
  const back = $("#askBack");
  $("#askTitle").textContent = t.title; $("#askNote").textContent = t.note;
  $("#askYes").textContent = t.yes; $("#askNo").textContent = t.no;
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
    if (!SHEET.matches || e.pointerType === "mouse" || d || e.target.closest("button, a, video")) return;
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
  cap = mountCaption({
    stage, wrap, app, spec: capSpec, haptic,
    typed: () => fitCap(),
    begin: () => {
      if (!S.caption.seed) S.caption.seed = newSeed(); // the hand is chosen before the first letter, so it doesn't change on Return
      capTab = S.tab; // the pane you wrote from comes back when you're done
      S.selected = null; S.tab = null; render();
    },
    commit: (text) => {
      if (text !== S.caption.text) { S.caption = { text, seed: S.caption.seed }; haptic(); }
      if (!REDUCED) morph();
      if (capTab && !S.selected) S.tab = capTab;
      capTab = null;
      render();
    },
  });
  $("#captionRow").addEventListener("click", (e) => { if (inBody(e)) { haptic(); cap.write(); } });
  const fileIn = $("#fileIn"), replaceIn = $("#replaceIn");
  const pick = () => fileIn.click();
  // The chooser can stay open while another window switches projects.
  for (const input of [fileIn, replaceIn]) {
    input.addEventListener("click", () => { input.dataset.target = importTarget(); });
    input.addEventListener("change", () => {
      const { target, id } = input.dataset;
      delete input.dataset.target;
      if (target && target !== importTarget()) toast(switched);
      else if (input === fileIn) addFiles(input.files);
      else replacePhoto(id, input.files[0]);
      input.value = "";
    });
  }
  $("#headAdd").addEventListener("click", (e) => { if (inBody(e)) pick(); });
  $("#emptyAdd").addEventListener("click", (e) => { e.stopPropagation(); pick(); });

  // Tapping the empty stage adds photos; tapping around the collage clears a selection or closes the sheet.
  wrap.addEventListener("click", (e) => {
    if (!inBody(e) || e.target.closest(".cell:not(.skeleton), .btn, .chin, .caption-in")) return;
    if (!S.photos.length) { pick(); return; }
    if (S.selected) { S.selected = null; render(); }
    else if (S.tab) { S.tab = null; render(); }
  });

  // drop photos (or a folder) anywhere
  const drop = $("#drop");
  let depth = 0;
  const hasFiles = (e) => Array.from(e.dataTransfer?.types || []).includes("Files");
  addEventListener("dragenter", (e) => { if (!hasFiles(e) || app.inert) return; e.preventDefault(); depth++; drop.classList.add("on"); });
  addEventListener("dragover", (e) => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = app.inert ? "none" : "copy"; });
  addEventListener("dragleave", (e) => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) drop.classList.remove("on"); });
  addEventListener("drop", async (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); depth = 0; drop.classList.remove("on");
    if (app.inert) return;
    const target = importTarget();
    const files = await filesFromDrop(e.dataTransfer);
    if (target !== importTarget()) return toast(switched);
    if (!app.inert) addFiles(files);
  });
  addEventListener("paste", (e) => {
    const files = Array.from(e.clipboardData?.files || []);
    if (files.length) { e.preventDefault(); if (!app.inert) addFiles(files); }
  });

  addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); exportCollage(); return; }
    if (asking || !$("#sheetBack").hidden) {
      if (e.key === "Escape") asking ? answer(false) : closeSheet();
      return;
    }
    if (e.target.closest("input")) return;
    if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key.toLowerCase() === "z" || e.key.toLowerCase() === "y")) {
      e.preventDefault();
      const kb = e.target.closest?.(".cell"), had = new Set(S.photos.map((p) => p.id));
      stepHistory(e.key.toLowerCase() === "z" && !e.shiftKey);
      // focus was on a photo: keep it on the photos (one that came back, else the selected, else the first), not on the page
      if (kb) requestAnimationFrame(() => {
        const back = S.photos.find((p) => !had.has(p.id));
        const el = (back && stage.querySelector(`.cell[data-id="${back.id}"]`)) || (document.activeElement === document.body && (stage.querySelector(".cell[aria-pressed=true]") || stage.querySelector(".cell[data-id]")));
        el?.focus({ preventScroll: true });
      });
      return;
    }
    if ((e.key === "Delete" || e.key === "Backspace") && S.selected) {
      e.preventDefault();
      const i = S.photos.findIndex((p) => p.id === S.selected), kb = e.target.closest?.(".cell");
      removePhoto(S.selected);
      // with a keyboard, focus goes on to the photo that took its place (or the one before), never lost to the page
      const next = S.photos[Math.min(i, S.photos.length - 1)];
      if (kb && next) requestAnimationFrame(() => stage.querySelector(`.cell[data-id="${next.id}"]`)?.focus({ preventScroll: true }));
      else if (kb) $("#headAdd")?.focus({ preventScroll: true });
    }
    // a focused photo: Enter or Space selects it; Alt + arrow swaps the selected photo with the one before or after it
    const focused = e.target.closest?.(".cell[data-id]:not(.skeleton)");
    if (focused && (e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); select(focused.dataset.id); return; }
    if (e.altKey && S.selected && (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown")) {
      const a = S.photos.findIndex((q) => q.id === S.selected), b = a + (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1);
      if (a >= 0 && b >= 0 && b < S.photos.length) {
        e.preventDefault();
        swapAt(a, b);
        stage.querySelector(`.cell[data-id="${S.selected}"]`)?.focus({ preventScroll: true });
      }
      return;
    }
    if (e.key === "Escape") {
      if (S.selected) { S.selected = null; render(); }
      else if (S.tab) { S.tab = null; render(); }
    }
  });

  // history
  $("#undoBtn").addEventListener("click", (e) => { if (inBody(e)) stepHistory(true); });
  $("#redoBtn").addEventListener("click", (e) => { if (inBody(e)) stepHistory(false); });
  $("#emptyUndo").addEventListener("click", (e) => { e.stopPropagation(); if (inBody(e)) stepHistory(true); });
  $("#emptyRedo").addEventListener("click", (e) => { e.stopPropagation(); if (inBody(e)) stepHistory(false); });

  // the selection tools
  $("#doneBtn").addEventListener("click", (e) => { if (!inBody(e)) return; S.selected = null; haptic(); render(); });
  $("#removeBtn").addEventListener("click", (e) => { if (inBody(e) && S.selected) removePhoto(S.selected); });
  $("#fitBtn").addEventListener("click", (e) => {
    const p = S.photos.find((q) => q.id === S.selected);
    if (!inBody(e) || !p) return;
    p.crop = null; saveCrop(p); haptic(); render();
  });
  $("#replaceBtn").addEventListener("click", (e) => { if (!inBody(e) || !S.selected) return; replaceIn.dataset.id = S.selected; replaceIn.click(); });
  $("#newBtn").addEventListener("click", (e) => { if (!inBody(e)) return; closeSheet(); Library.fresh({ from: "sheet" }); });

  // tabs: tapping a tab opens its pane, tapping it again closes it
  $("#tabs").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-v]");
    if (!b || !inBody(e)) return;
    S.tab = S.tab === b.dataset.v ? null : b.dataset.v;
    haptic();
    render();
    // the grabbers on the lines appear with the pane; say once what they're for
    if (S.tab === "layout" && S.photos.length > 1) once("collage.hint.lines", "Drag the lines to resize.");
    else dismissHint("lines"); // the lines are gone with the pane
  });
  bindSeg($("#modeSeg"), (v) => { S.mode = v; S.variant = 0; S.slots = null; S.tree = null; if (v !== "strips") S.counts = null; render(); });
  bindSeg($("#formatSeg"), (v) => {
    S.format = v;
    if (!REDUCED) morph();
    render();
  });
  bindSeg($("#colorSeg"), (v) => { S.paper = v; render(); });
  bindSeg($("#lookSeg"), (v) => { BW.pickLook(v); render(); });
  $("#adjustBtn").addEventListener("click", (e) => {
    if (!inBody(e) || !S.selected) return;
    S.adjust = !S.adjust;
    haptic();
    render();
    if (S.adjust && COARSE) once("collage.hint.compare", "Hold to see the original.");
  });
  bindSeg($("#movieSizeSeg"), (v) => { movieWidth = +v; setSeg($("#movieSizeSeg"), v); prepareFile(); });
  bindSeg($("#sizeSeg"), (v) => { S.size = +v; setSeg($("#sizeSeg"), v); writeURL(); prepareFile(); });

  $("#shuffleBtn").addEventListener("click", (e) => {
    if (!inBody(e)) return;
    const opts = solve().options || 1;
    S.counts = null; S.slots = null;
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
    S.slots = null; // new rows: the frames fit the photos again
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
  $("#downloadBtn").addEventListener("click", (e) => { if (job || lastExport?.key !== exportKey()) e.preventDefault(); });
  $("#shareBtn").addEventListener("click", async (e) => {
    if (job || lastExport?.key !== exportKey() || !inBody(e)) return;
    try { await navigator.share({ files: [lastExport.file] }); }
    catch (err) { if (err.name !== "AbortError") toast("Couldn't open sharing. Use Download."); }
  });

  document.addEventListener("touchstart", () => {}, { passive: true });
  const putAway = () => { writeURLNow(); settle(); saveHistory(); };
  addEventListener("pagehide", putAway);
  document.addEventListener("visibilitychange", () => { if (document.hidden) putAway(); });

  // iOS: no pinch-zooming the app itself
  for (const t of ["gesturestart", "gesturechange"]) document.addEventListener(t, (e) => e.preventDefault());

  // Re-fit whenever the stage area changes size, including every frame while the sheet slides.
  new ResizeObserver(() => { fitStage(); syncSliders(); placeToast(); if (tipUp && !tipUp.waiting) placeTip(); cap.paint(); }).observe(wrap);
  BW.watch(stage, ratio); // developed copies and grain redraw at the new size once it settles
  SHEET.addEventListener("change", () => { render(); refreshSegs(); });
  addEventListener("resize", () => refreshSegs());
  if (document.fonts) document.fonts.ready.then(() => { refreshSegs(); syncSliders(); syncSheet(); });

  bindSliders();
  bindGestures();
}

readURL();
loadCaption();
if (COARSE) {
  $(".empty-title").textContent = "Add photos or videos.";
  $("#emptyAdd").textContent = "Choose from library";
  $("#emptyNote").textContent = "Up to 30. Nothing leaves your phone.";
}
bind();
render();
const load = () => restore().then(() => {
  if (!S.photos.length) return;
  render();
  setTimeout(() => { for (const p of S.photos) if (wantsSharp(p)) sharpen(p); }, 1200); // zoomed ones sharpen once things settle
}).finally(() => {
  slotsLoaded = true;
  if (!H.cur) resetHistory();
  document.body.classList.remove("booting");
  // the handwriting: at once if there's a caption to draw, else once things are quiet
  if (S.caption.text) handReady().then(() => cap.paint(), () => {});
  else setTimeout(() => handReady().catch(() => {}), 600);
  Library.loaded();
});
load();

/* Another collage from the library (library.mjs) has just been put in the working keys: everything in
   memory goes, and it loads the way a refresh would. */
function reopen() {
  generation++;
  cancelJob();
  clips.reset();
  clearTimeout(H.timer);
  const mem = new Set(S.photos);
  for (const d of [...H.past, ...H.future, H.cur]) if (d) for (const p of d.photos) mem.add(p);
  mem.forEach(forget);
  S.photos = []; H.past = []; H.future = []; H.cur = null;
  Object.assign(S, { selected: null, adjust: false, tab: null, counts: null, variant: 0, slots: null, tree: null, caption: { text: "", seed: 0 } });
  savedOrder = ""; slotsLoaded = false;
  document.body.classList.add("booting"); // no empty state or easing in between: the next frame is the collage
  readURL();
  loadCaption();
  return load().then(() => { render(); writeURLNow(); });
}
Library.attach({
  flush: () => { settle(); saveHistory(); writeURLNow(); },
  playback: clips.sync,
  info: () => ({ busy: busy > 0 || !!job, n: S.photos.length, videos: videoCount(), order: S.photos.map((p) => p.id).join(","), caption: S.caption.text, format: S.format, paper: S.paper, sig: docSig(docNow()) }),
  preview, reopen, ask, toast, haptic, once, dismissHint, state: () => window.collage.state(),
});

/* Offline: sw.js keeps the app on the device. Each time it opens online the worker is asked to
   refresh what it keeps, so the next flight has this version. */
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  // after the page has loaded, or 4s at most: a slow third-party script mustn't keep it from happening
  let once = false;
  const keep = () => {
    if (once) return;
    once = true;
    navigator.serviceWorker.register("/collage/sw.js", { scope: "/collage/", updateViaCache: "none" }).then(() => navigator.serviceWorker.ready).then((reg) => {
      if (navigator.onLine && reg.active) reg.active.postMessage("warm");
    }).catch(() => {});
  };
  if (document.readyState === "complete") keep();
  else { addEventListener("load", keep, { once: true }); setTimeout(keep, 4000); }
}

/* A home screen app is resumed, not reloaded, so it could run an old version for weeks. Coming back
   to it online, it checks whether the page now asks for a newer app.mjs and, if so, reloads into it.
   A reload loses nothing (everything is saved as it changes), but it never interrupts typing, an
   export or an open sheet. */
{
  const mine = new URL(import.meta.url).searchParams.get("v");
  let checked = 0;
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden || !navigator.onLine || !mine || Date.now() - checked < 60000) return;
    checked = Date.now();
    try {
      const html = await (await fetch("/collage/", { cache: "no-cache" })).text();
      const live = /app\.mjs\?v=(\w+)/.exec(html)?.[1];
      const busyNow = busy || job || !$("#sheetBack").hidden || !$("#askBack").hidden || document.activeElement?.matches?.("input, textarea, [contenteditable]");
      if (live && live !== mine && !busyNow) { writeURLNow(); settle(); saveHistory(); location.reload(); }
    } catch {}
  });
}

/* ---------- for agents ----------
   Everything a person can do here, as tools: WebMCP (navigator.modelContext) for agents in the
   browser, and the same functions on window.collage for agents that run scripts in the page. Each
   one goes through the same code as a tap, so it lands in Undo, is saved as it happens and survives
   a refresh. The allowed values are read from the app's own buttons, so the tools never fall behind
   the UI. Documented in llms.txt. */
{
  const opts = (seg) => $$(`${seg} button[data-v]`).map((b) => b.dataset.v);
  const photoAt = (i) => {
    const p = S.photos[i];
    if (!p) throw new Error(`No photo at index ${i}; there are ${S.photos.length} (0-based).`);
    return p;
  };
  const state = () => {
    const res = solve();
    return {
      photos: S.photos.map((p, i) => ({ index: i, id: p.id, name: p.name, type: p.video ? "video" : "photo", duration: p.duration, aspect: +p.a.toFixed(4), crop: p.crop ? { zoom: p.crop.z, x: +p.crop.fx.toFixed(4), y: +p.crop.fy.toFixed(4) } : null, filter: p.edit?.filter || null, light: p.edit?.light || 0 })),
      layout: S.mode, rows: S.mode === "strips" ? res.counts || null : null, variant: S.variant, variants: res.options || 1,
      ...ED.describe(), // custom: made by hand; tree: the layout on screen, sizes and all
      format: S.format, frame: S.frame, gutter: S.gutter, paper: S.paper, look: S.look, contrast: S.contrast, grain: S.grain, exportWidth: hasVideo() ? movieWidth : S.size,
      caption: S.caption.text, framesPinned: !!S.slots,
      selected: S.selected ? S.photos.findIndex((p) => p.id === S.selected) : null,
      canUndo: !!canUndo(), canRedo: !!canRedo(), maxPhotos: MAX_PHOTOS, exportType: hasVideo() ? "video" : "image",
      options: { layout: opts("#modeSeg"), format: opts("#formatSeg"), paper: opts("#colorSeg"), look: opts("#lookSeg"), exportWidth: opts(hasVideo() ? "#movieSizeSeg" : "#sizeSeg").map(Number), frame: [0, 5], gutter: [0, 8], contrast: [-100, 100], grain: [0, 100], filter: [...BW.Develop.FILTERS], light: [-100, 100], captionLength: 48 },
    };
  };
  const done = () => { render(); settle(); return state(); }; // settle: an agent's change is its own Undo step at once

  const remoteFile = async (url, index) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const blob = await r.blob();
    const fallback = isVideo(blob) ? `video-${index}` : `photo-${index}.jpg`;
    const name = decodeURIComponent((/^data:/.test(url) ? "" : new URL(url, location.href).pathname.split("/").pop()) || fallback);
    // Keep support for image endpoints with no Content-Type or filename.
    const type = blob.type || (isVideo({ name }) ? "" : "image/jpeg");
    const file = new File([blob], name, { type });
    if (!isMedia(file)) throw new Error("Expected an image or video");
    return file;
  };
  const api = {
    state,
    async addPhotos({ urls }) {
      if (!Array.isArray(urls) || !urls.length) throw new Error("urls: a list of image or video URLs (https, data: or blob:).");
      const target = importTarget();
      const files = new Map(), failed = [];
      const fail = (url, error) => failed.push({ url: String(url).slice(0, 120), error });
      for (const url of urls) {
        try { files.set(await remoteFile(url, S.photos.length + files.size + 1), url); }
        catch (err) { fail(url, String(err.message || err)); }
        if (target !== importTarget()) throw new Error(switched);
      }
      const added = files.size && await addFiles([...files.keys()], (f) => fail(files.get(f), "Couldn't read this file"));
      if (target !== importTarget()) throw new Error(switched);
      settle();
      return { added: added || 0, failed, state: state() };
    },
    setStyle(o = {}) {
      const st = state(), bad = (k, v) => { throw new Error(`${k} must be one of ${JSON.stringify(st.options[k])}, not ${JSON.stringify(v)}.`); };
      if (o.layout != null) { if (!st.options.layout.includes(o.layout)) bad("layout", o.layout); S.mode = o.layout; S.variant = 0; S.slots = null; S.tree = null; if (o.layout !== "strips") S.counts = null; }
      if (o.format != null) { const f = String(o.format).replace("x", ":"); if (!st.options.format.includes(f)) bad("format", o.format); S.format = f; }
      if (o.paper != null) { if (!st.options.paper.includes(o.paper)) bad("paper", o.paper); S.paper = o.paper; }
      if (o.look != null) {
        const look = ({ color: "original", colour: "original", bw: "noir", "black and white": "noir", "black-and-white": "noir" })[String(o.look).toLowerCase()] || o.look;
        if (!st.options.look.includes(look)) bad("look", o.look);
        BW.pickLook(look); // a look starts from its own contrast and grain, as in the app
      }
      if (o.contrast != null) S.contrast = clamp(Math.round(+o.contrast) || 0, -100, 100);
      if (o.grain != null) S.grain = clamp(Math.round(+o.grain) || 0, 0, 100);
      if (o.frame != null) S.frame = clamp(Math.round(+o.frame * 10) / 10 || 0, 0, 5);
      if (o.gutter != null) S.gutter = clamp(Math.round(+o.gutter * 20) / 20 || 0, 0, 8);
      if (o.exportWidth != null) { if (!st.options.exportWidth.includes(+o.exportWidth)) bad("exportWidth", o.exportWidth); if (hasVideo()) movieWidth = +o.exportWidth; else S.size = +o.exportWidth; }
      if (o.rows != null) {
        const rows = o.rows.map(Number);
        if (rows.some((c) => !(c >= 1)) || rows.reduce((s, c) => s + c, 0) !== S.photos.length) throw new Error(`rows must be whole numbers ≥ 1 adding up to the ${S.photos.length} photos.`);
        S.mode = "strips"; S.counts = rows; S.variant = 0; S.slots = null;
      }
      return done();
    },
    setLayout({ tree } = {}) { if (tree === undefined) throw new Error("tree: a split tree, or null for the automatic layout."); ED.set(tree); return done(); },
    saveLayout() { ED.save(); return state(); },
    shuffle() { const n = solve().options || 1; S.counts = null; S.slots = null; S.variant = (S.variant + 1) % n; return done(); },
    swapPhotos({ a, b }) { photoAt(a); photoAt(b); swapAt(a, b); return done(); },
    movePhoto({ from, to }) {
      const p = photoAt(from); if (!(to >= 0 && to < S.photos.length)) throw new Error(`to must be 0–${S.photos.length - 1}.`);
      S.photos.splice(from, 1); S.photos.splice(to, 0, p); S.slots = null; return done();
    },
    async replacePhoto({ index, url }) {
      const p = photoAt(index), target = importTarget();
      const file = await remoteFile(url, index + 1);
      if (target !== importTarget()) throw new Error(switched);
      await replacePhoto(p.id, file);
      if (target !== importTarget()) throw new Error(switched);
      if (S.photos.includes(p)) throw new Error("Couldn't read the replacement file.");
      S.selected = null; return done();
    },
    editPhoto({ index, filter, light }) {
      const p = photoAt(index), F = BW.Develop.FILTERS;
      if (filter != null && !F.includes(filter)) throw new Error(`filter must be one of ${JSON.stringify(F)}.`);
      const e = { filter: null, light: 0, ...(p.edit || {}) };
      if (filter !== undefined) e.filter = filter;
      if (light != null) e.light = clamp(Math.round(+light) || 0, -100, 100);
      p.edit = e.filter || e.light ? { filter: e.filter, light: e.light } : null;
      saveCrop(p); return done();
    },
    setCaption({ text = "" } = {}) {
      const t = cleanCaption(text); // 48 at most, never splitting an emoji
      S.caption = { text: t, seed: S.caption.seed || newSeed() };
      if (t) handReady().then(() => cap?.paint(), () => {});
      return done();
    },
    removePhoto({ index }) { removePhoto(photoAt(index).id); settle(); return state(); },
    cropPhoto({ index, zoom = 1, x = 0.5, y = 0.5 }) {
      const p = photoAt(index), z = clamp(+zoom || 1, 1, MAX_ZOOM);
      p.crop = z === 1 && x === 0.5 && y === 0.5 ? null : { z, fx: clamp(+x, 0, 1), fy: clamp(+y, 0, 1) };
      saveCrop(p); return done();
    },
    undo() { stepHistory(true); return state(); },
    redo() { stepHistory(false); return state(); },
    async export({ width, download = false, dataURL = false } = {}) {
      if (!S.photos.length) throw new Error("Add photos first.");
      if (hasVideo() && dataURL) throw new Error("Video exports return a blob URL. Omit dataURL.");
      if (S.caption.text) await handReady();
      const sizes = state().options.exportWidth;
      if (width != null && !sizes.includes(+width)) throw new Error(`width must be one of ${sizes.join(", ")}.`);
      const [W, H] = exportSize(+width);
      const blob = await renderFile(W, H, exportJob());
      const name = filename(blob), url = URL.createObjectURL(blob);
      if (download) { const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); }
      const out = { name, width: W, height: H, bytes: blob.size, type: blob.type, url };
      if (dataURL) {
        if (W > 2160) throw new Error("dataURL is for widths up to 2160; use url or download for bigger.");
        out.dataURL = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
      }
      return out;
    },
    startOver({ confirm } = {}) {
      if (confirm !== true) throw new Error("This removes every photo. Pass confirm: true if the person asked for it.");
      generation++;
      const all = S.photos;
      S.photos = []; S.selected = null; S.counts = null; S.variant = 0; S.tab = null; S.slots = null;
      S.caption = { text: "", seed: 0 };
      DB.put("meta", "order", ""); savedOrder = ""; // only this collage's photos go; the library's stay
      resetHistory(); dropSteps([{ photos: all }]);
      render(); return state();
    },
  };
  Object.assign(api, Library.api); // the library: list, open, new, delete (library.mjs)
  window.collage = api;

  const n = { type: "integer", minimum: 0 }, idx = (d) => ({ ...n, description: d });
  const TOOLS = [
    ["collage_get_state", "Read the collage: its photos and videos (0-based index, name, type, aspect, crop), layout, rows, the layout tree on screen (custom: made by hand) and savedLayouts, format, frame, gutter, paper, look, export type and width, Undo/Redo, and every allowed value.", { type: "object", properties: {} }, () => api.state(), true],
    ["collage_add_photos", "Add photos or videos from URLs (https with CORS, data: or blob:). Up to 30 total; the layout adjusts itself.", { type: "object", properties: { urls: { type: "array", items: { type: "string" }, minItems: 1 } }, required: ["urls"] }, (a) => api.addPhotos(a)],
    ["collage_set_style", "Change the layout and look. Any of: layout (auto, strips, mosaic), rows (photos per row, strips only, must add up to the photo count), format (4:5, 3:4, 1:1, 9:16, 3:2), frame (0–5, % of width), gutter (0–8, % of width), paper (black, white, cream), look (original = Color, mono, silver, noir, grit; 'color' and 'bw' also work; a look resets contrast and grain to its own), contrast (-100–100) and grain (0–100) for a black-and-white look, exportWidth (720 or 1080 for videos, 1080, 2160, 4320 or 8640 for photos).", { type: "object", properties: { layout: { type: "string", enum: ["auto", "strips", "mosaic"] }, rows: { type: "array", items: { type: "integer", minimum: 1 } }, format: { type: "string", enum: ["4:5", "3:4", "1:1", "9:16", "3:2"] }, frame: { type: "number", minimum: 0, maximum: 5 }, gutter: { type: "number", minimum: 0, maximum: 8 }, paper: { type: "string", enum: ["black", "white", "cream"] }, look: { type: "string", enum: ["original", "mono", "silver", "noir", "grit", "color", "bw"] }, contrast: { type: "integer", minimum: -100, maximum: 100 }, grain: { type: "integer", minimum: 0, maximum: 100 }, exportWidth: { type: "integer", enum: [720, 1080, 2160, 4320, 8640] } } }, (a) => api.setStyle(a)],
    ["collage_set_layout", "Set the layout by hand, like dragging the lines between photos. tree is a split: { split: \"x\" (side by side) or \"y\" (stacked), sizes: [shares, any positive numbers, normalised], kids: [photo index or another split] }, using every photo index exactly once. collage_get_state returns the tree on screen (custom or automatic) to start from. tree: null goes back to the automatic layout.", { type: "object", properties: { tree: { type: ["object", "null"] } }, required: ["tree"] }, (a) => api.setLayout(a)],
    ["collage_save_layout", "Keep the hand-made layout on screen in Your layouts on this device, to use again with the same number of photos (they're listed in collage_get_state as savedLayouts; pass one to collage_set_layout).", { type: "object", properties: {} }, () => api.saveLayout()],
    ["collage_set_caption", "Write a handwritten caption on a band under the photos, like a Polaroid (up to 48 characters; an empty text removes it).", { type: "object", properties: { text: { type: "string", maxLength: 48 } }, required: ["text"] }, (a) => api.setCaption(a)],
    ["collage_edit_photo", "One photo's own black-and-white settings: filter (the coloured glass in front of the lens: blue, green, none, yellow, orange, red; null follows the look) and light (-100–100).", { type: "object", properties: { index: idx("index of the photo"), filter: { type: ["string", "null"] }, light: { type: "integer", minimum: -100, maximum: 100 } }, required: ["index"] }, (a) => api.editPhoto(a)],
    ["collage_replace_photo", "Replace one tile with an image or video URL (https with CORS, data: or blob:); its frame stays.", { type: "object", properties: { index: idx("index of the photo to replace"), url: { type: "string" } }, required: ["index", "url"] }, (a) => api.replacePhoto(a)],
    ["collage_shuffle", "Try the next arrangement of the same photos. Each layout usually has several (in strips it changes the photos per row); get_state.variants says how many, and 1 means there is nothing to shuffle.", { type: "object", properties: {} }, () => api.shuffle()],
    ["collage_swap_photos", "Swap two photos' places. The frames stay as they are and each photo is cropped to its new frame.", { type: "object", properties: { a: idx("index of one photo"), b: idx("index of the other") }, required: ["a", "b"] }, (a) => api.swapPhotos(a)],
    ["collage_move_photo", "Move a photo to another position in the order; the layout is rebuilt for the new order.", { type: "object", properties: { from: idx("current index"), to: idx("new index") }, required: ["from", "to"] }, (a) => api.movePhoto(a)],
    ["collage_remove_photo", "Remove one photo. Undo brings it back.", { type: "object", properties: { index: idx("index of the photo") }, required: ["index"] }, (a) => api.removePhoto(a)],
    ["collage_crop_photo", "Zoom and position a photo inside its frame: zoom 1 (fills the frame) to 5; x and y (0–1) are the point of the photo at the frame's centre. zoom 1, x 0.5, y 0.5 resets it.", { type: "object", properties: { index: idx("index of the photo"), zoom: { type: "number", minimum: 1, maximum: 5 }, x: { type: "number", minimum: 0, maximum: 1 }, y: { type: "number", minimum: 0, maximum: 1 } }, required: ["index"] }, (a) => api.cropPhoto(a)],
    ["collage_undo", "Undo the last change.", { type: "object", properties: {} }, () => api.undo()],
    ["collage_redo", "Redo the change just undone.", { type: "object", properties: {} }, () => api.redo()],
    ["collage_export", "Export photo collages as JPEG (width 1080, 2160, 4320 or 8640). Any video switches to silent MP4 or WebM (width 720 or 1080), as long as the longest clip. download: true saves the file in the browser. dataURL: true also returns photo-only collages as a data URL (widths up to 2160). Returns width, height, bytes and a blob URL.", { type: "object", properties: { width: { type: "integer" }, download: { type: "boolean" }, dataURL: { type: "boolean" } } }, (a) => api.export(a)],
    ["collage_start_over", "Remove every photo from the open collage and start it again (collage_new_collage keeps it instead). Only when the person asked for it: pass confirm: true.", { type: "object", properties: { confirm: { type: "boolean" } }, required: ["confirm"] }, (a) => api.startOver(a)],
    ...Library.TOOLS,
  ];
  const mc = navigator.modelContext;
  if (mc) {
    const tools = TOOLS.map(([name, description, inputSchema, run, readOnly]) => ({
      name, description, inputSchema, annotations: { readOnlyHint: !!readOnly },
      async execute(args) {
        try { return { content: [{ type: "text", text: JSON.stringify(await run(args || {})) }] }; }
        catch (err) { return { isError: true, content: [{ type: "text", text: String(err.message || err) }] }; }
      },
    }));
    try {
      if (typeof mc.provideContext === "function") mc.provideContext({ tools });
      else if (typeof mc.registerTool === "function") for (const t of tools) mc.registerTool(t);
    } catch (err) { console.warn("WebMCP", err); }
  }
}

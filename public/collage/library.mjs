/* The library: every collage kept on this device, and the way between them.

   The open collage lives where it always has (localStorage collage.history, .settings, .caption and
   .slots, and its photo order in IndexedDB "collage" meta), so app.mjs hardly knows there are others.
   The rest are parked in IndexedDB "collage-library" (store "collages"): one record each, with a small
   cover, the facts the grid shows, and, while it isn't open, its saved state. Opening one parks the
   open collage and moves the other's state into the working keys, then the app loads it the way a
   refresh would. Photos of every collage share the "collage" photos store; their ids never repeat,
   so nothing has to be copied, and a collage that goes takes its photos with it.

   Why not one set of keys per collage: localStorage holds about 5 MB for the whole site and a
   collage's Undo history can be a few hundred KB, so only the open one is kept there (written at once,
   so a refresh loses nothing); IndexedDB has room for the shelf. */

const $ = (s) => document.querySelector(s);
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const COARSE = matchMedia("(pointer: coarse)").matches;
const EASE = "cubic-bezier(0.32,0.72,0,1)"; // --ease-drawer
const WORK = ["history", "settings", "caption", "slots"]; // the open collage's localStorage keys: collage.<k>
const CUR = "collage.current"; // which collage the working keys belong to
const SWITCH = "collage.switching"; // a switch whose photo order is still to be written (see checkout())
const COVER = 640; // long edge of a cover, in pixels; a tile is at most ~240pt wide

/* ---------- storage ---------- */
const opened = {};
function idb(name, upgrade) {
  return opened[name] || (opened[name] = new Promise((res, rej) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => upgrade(r.result);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
}
// the app's own database, opened the same way app.mjs opens it (whoever comes first creates it)
const photosDB = () => idb("collage", (d) => { for (const s of ["photos", "meta"]) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s); });
const libDB = () => idb("collage-library", (d) => d.createObjectStore("collages", { keyPath: "id" }));
async function tx(db, store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode), req = fn(t.objectStore(store));
    t.oncomplete = () => res(req && "result" in req ? req.result : undefined);
    t.onerror = t.onabort = () => rej(t.error);
  });
}
const quiet = (p) => p.catch((err) => { console.warn("library", err); });
const putRec = (r) => tx(libDB, "collages", "readwrite", (s) => s.put(r));
// WebKit can reject a cover blob read from an earlier session. Keep the edits
// and media order even if the library needs to rebuild the thumbnail later.
const saveRec = (r) => quiet(putRec(r).catch((err) => {
  if (!r.cover) throw err;
  return putRec({ ...r, cover: null });
}));
const dropRec = (id) => quiet(tx(libDB, "collages", "readwrite", (s) => s.delete(id)));
const putOrder = (order) => quiet(tx(photosDB, "meta", "readwrite", (s) => s.put(order, "order")));
function dropPhotos(ids) {
  if (!ids.size) return;
  for (const store of ["photos", "meta"]) quiet(tx(photosDB, store, "readwrite", (s) => { for (const id of ids) s.delete(id); }));
}

const ls = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
function lsSet(k, v) {
  try {
    if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v);
  } catch { // out of room: a long history keeps its newest steps, as app.mjs does
    try {
      const h = JSON.parse(v);
      localStorage.setItem(k, JSON.stringify({ past: h.past.slice(-20), future: [], cur: h.cur }));
    } catch { try { localStorage.removeItem(k); } catch {} }
  }
}

const recs = new Map(); // id → { id, created, updated, seen, n, caption, format, paper, sig, cover (Blob), state }
let cur = ""; // the open collage
// A switch in a second tab can land before this tab receives its storage event.
export const currentId = () => ls(CUR) || cur;
let pending = null; // a deleted collage Undo can still bring back: { rec, timer, until }
const newId = () => `c${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36).padStart(2, "0")}`;
const blank = (id) => ({ id, created: Date.now(), updated: Date.now(), seen: Date.now(), n: 0, caption: "", format: "3:4", paper: "black", sig: null, cover: null, state: null });

/* On load: finish a switch the page was closed in the middle of, read the shelf, and give the open
   collage a record. The first time this version runs, that's the one collage there was: it becomes
   the first in the library, untouched where it is. */
const readAll = async () => { recs.clear(); for (const r of (await quiet(tx(libDB, "collages", "readonly", (s) => s.getAll()))) || []) recs.set(r.id, r); };
export const ready = (async () => {
  try {
    const sw = JSON.parse(ls(SWITCH) || "null");
    if (sw) { await putOrder(sw.order || ""); localStorage.removeItem(SWITCH); }
  } catch (err) { console.warn("library", err); }
  await readAll();
  cur = ls(CUR) || "";
  if (!recs.has(cur)) { // (if the shelf can't be read at all, the open collage still gets a record, in memory)
    cur = newId();
    const r = blank(cur);
    recs.set(cur, r);
    await saveRec(r);
    lsSet(CUR, cur);
  }
})();

// the photo ids in a saved state: its order and every Undo step
function idsOf(st, into = new Set()) {
  if (!st) return into;
  for (const id of String(st.order || "").split(",")) if (id) into.add(id);
  try {
    const h = JSON.parse(st.history || "null");
    if (h) for (const d of [...(h.past || []), ...(h.future || []), h.cur]) if (d && d.ids) for (const id of d.ids) into.add(id);
  } catch {}
  return into;
}
/* The photos other collages need, so the app's sweep of photos nothing needs leaves them alone. */
export async function others() {
  await ready;
  const ids = new Set();
  for (const r of recs.values()) if (r.id !== cur) idsOf(r.state, ids);
  if (pending) idsOf(pending.rec.state, ids);
  return ids;
}

/* ---------- the app's side (app.mjs attaches) ---------- */
let A = null;
const lib = $("#library"), grid = $("#libGrid"), btn = $("#libBtn"), appEl = $("#app");
let open = false, busy = false;

export function attach(hooks) {
  A = hooks;
  btn.addEventListener("click", () => show());
  $("#libNew").addEventListener("click", () => fresh());
  bindGrid();
  lib.addEventListener("scroll", () => lib.classList.toggle("scrolled", lib.scrollTop > 4), { passive: true });
  // while the library is up, keys, paste and dropped files don't reach the collage behind it
  addEventListener("keydown", (e) => {
    if (!open || !$("#askBack").hidden) return;
    e.stopPropagation();
    if (e.key === "Escape" && recs.get(cur)?.n) { e.preventDefault(); openCollage(cur); }
    const t = document.activeElement?.closest?.(".tile");
    if (t && (e.key === "Delete" || e.key === "Backspace")) { e.preventDefault(); confirmDelete(t.dataset.id); }
  }, true);
  for (const t of ["paste", "dragenter", "dragover", "drop"]) addEventListener(t, (e) => { if (open) { e.stopPropagation(); if (t !== "paste") e.preventDefault(); } }, true);
  new MutationObserver(syncBtn).observe(appEl, { attributes: true, attributeFilter: ["class"] });
  syncBtn();
  // another tab opened another collage: the working keys are its now, so this tab loads it too
  // (without saving what it has: that would write this collage over that one)
  addEventListener("storage", async (e) => {
    if (e.key !== CUR || !e.newValue || e.newValue === cur) return;
    cur = e.newValue;
    await readAll();
    if (!recs.has(cur)) recs.set(cur, blank(cur));
    await A.reopen();
    if (open) renderGrid();
    syncBtn();
  });
}
// photos still coming in belong to the collage they were added to
const importing = () => { if (!A.info().busy) return false; A.toast("Still working. Try again in a moment."); return true; };
// after every load of a collage (app.mjs): the button, and a cover made while things are quiet
export async function loaded() {
  await ready;
  syncBtn();
  const r = recs.get(cur);
  if (r && !r.cover && A.info().n) setTimeout(() => { if (!open && !busy) refresh(true); }, 2500);
}

const listed = () => [...recs.values()].filter((r) => r.n > 0).sort((a, b) => (b.id === cur) - (a.id === cur) || b.seen - a.seen);
function syncBtn() {
  const any = !appEl.classList.contains("is-empty") || listed().some((r) => r.id !== cur);
  btn.classList.toggle("off", !any);
  btn.inert = !any;
}
/* The button sits in the stage's top-left corner; the collage keeps clear of it (fitStage()). It's
   faded, not removed, when there's nothing to show, so the collage doesn't jump when it appears. */
export function corner() {
  const w = $("#stageWrap");
  if (!btn || !btn.offsetParent || !w) return null;
  return [btn.offsetLeft + btn.offsetWidth - w.offsetLeft + 2, btn.offsetTop + btn.offsetHeight - w.offsetTop + 2];
}

/* The open collage's record, brought up to date: what the grid says, and (with cover) its picture.
   One at a time: a second call waits for the first and then finds little left to do. */
let making = Promise.resolve();
const refresh = (cover) => (making = making.then(() => update(cover), () => update(cover)));
async function update(cover) {
  const r = recs.get(cur), i = A.info();
  if (!r) return;
  if (i.sig !== r.sig) { r.sig = i.sig; r.updated = Date.now(); r.cover = null; }
  Object.assign(r, { n: i.n, videos: i.videos, caption: i.caption, format: i.format, paper: i.paper });
  if (cover && i.n && !r.cover) {
    try {
      const url = await A.preview(COVER, 0.8);
      r.cover = await (await fetch(url)).blob();
      URL.revokeObjectURL(url);
    } catch (err) { console.warn("cover", err); }
  }
  await saveRec(r);
}
/* The cover is redrawn in the background a little after the last change, while nothing is moving, so
   the library opens (and a switch starts) without drawing it first. */
let idle = 0;
export function changed() {
  clearTimeout(idle);
  idle = setTimeout(() => {
    if (!A || open || busy || document.hidden) return;
    const r = recs.get(cur), i = A.info();
    if (!r || !i.n || (r.cover && i.sig === r.sig)) return;
    const moving = appEl.matches(".hands, .lifting, .writing") || document.querySelector("#stage.live") || i.busy || !$("#sheetBack").hidden;
    if (moving) return changed();
    refresh(true);
  }, 1500);
}
const working = (order) => ({ order, ...Object.fromEntries(WORK.map((k) => [k, ls(`collage.${k}`)])) });

/* Leave the open collage: parked with its state, or, if it has no photos, let go (an empty collage
   isn't kept, like an empty note). */
async function leave() {
  A.flush();
  const r = recs.get(cur), i = A.info();
  if (!i.n) { recs.delete(cur); await dropRec(cur); return; }
  await refresh(true);
  r.state = working(i.order);
  r.seen = Date.now();
  await saveRec(r);
}
/* Make another collage the open one. The working keys, which collage they belong to and the order
   still to be written change in one synchronous step; IndexedDB can't join it, so the order is noted
   (collage.switching) and written again on the next load if the page goes in between. */
async function checkout(id, st) {
  try { localStorage.setItem(SWITCH, JSON.stringify({ order: st.order || "" })); } catch {}
  for (const k of WORK) lsSet(`collage.${k}`, st[k]);
  lsSet(CUR, id);
  cur = id;
  await putOrder(st.order || "");
  try { localStorage.removeItem(SWITCH); } catch {}
}
// a new collage keeps the style of the last one (as Start over did), not its rows or layout variant
function inherit() {
  const q = new URLSearchParams(ls("collage.settings") || "");
  q.delete("rows"); q.delete("v"); q.delete("tree"); // a layout made by hand was for those photos
  return String(q);
}
async function startNew() {
  const r = blank(newId());
  recs.set(r.id, r);
  await saveRec(r);
  await checkout(r.id, { order: "", settings: inherit() });
}
async function switchTo(id) {
  await leave();
  const r = recs.get(id);
  await checkout(id, r.state || {});
  r.state = null; // the working keys have it now
  r.seen = Date.now();
  await saveRec(r);
}

/* ---------- motion ---------- */
const rectOf = (el) => el.getBoundingClientRect();
// where an element sits once nothing around it is moving (the app recedes behind a sheet)
const restRect = (el) => { let x = 0, y = 0, e = el; while (e) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { left: x, top: y, width: el.offsetWidth, height: el.offsetHeight }; };
/* A picture of the collage flies between the editor and its tile, like Photos' zoom. It's laid out
   at the bigger of the two sizes and scaled, so it stays sharp. */
async function fly(src, from, to, { fade = false } = {}) {
  if (REDUCED || !from.width || !to.width) return { el: null, done: Promise.resolve() };
  const B = from.width >= to.width ? from : to;
  const el = document.createElement("img");
  el.className = "lib-fly"; el.alt = ""; el.src = src;
  Object.assign(el.style, { left: `${B.left}px`, top: `${B.top}px`, width: `${B.width}px`, height: `${B.height}px` });
  const tf = (r) => `translate(${r.left - B.left}px,${r.top - B.top}px) scale(${r.width / B.width},${r.height / B.height})`;
  el.style.transform = tf(from);
  document.body.append(el);
  await Promise.race([el.decode().catch(() => {}), wait(600)]);
  const frames = [{ transform: tf(from), opacity: 1 }, { transform: tf(to), opacity: fade ? 0.15 : 1 }];
  const a = el.animate(frames, { duration: 440, easing: EASE, fill: "forwards" });
  // never wait on it for good: a busy library ignores taps, and a hidden tile waits for this to show again
  return { el, done: Promise.race([a.finished.catch(() => {}), wait(1200)]) };
}
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// the collage on screen is ready to be seen: its photos decoded and, in black and white, developed
async function settled(ms = 1500) {
  const t0 = performance.now(), imgs = [...document.querySelectorAll("#stage .cell img")];
  await Promise.race([Promise.all(imgs.map((i) => i.decode().catch(() => {}))), wait(ms)]);
  while (performance.now() - t0 < ms && document.querySelector("#stage.noir .cell:not(.dev-on):not(.gone) img")) await frame();
}
function setOpen(on) {
  open = on;
  if (!on) A?.dismissHint?.("libhold");
  appEl.inert = on;
  document.body.classList.toggle("in-library", on);
  A.playback();
}

/* ---------- the grid ---------- */
const covers = new Map(); // id → { blob, url }
const coverURL = (r) => {
  if (!r.cover) return "";
  const c = covers.get(r.id);
  if (c && c.blob === r.cover) return c.url;
  if (c) URL.revokeObjectURL(c.url);
  const url = URL.createObjectURL(r.cover);
  covers.set(r.id, { blob: r.cover, url });
  return url;
};
const RATIO = { "4:5": 4 / 5, "3:4": 3 / 4, "1:1": 1, "9:16": 9 / 16, "3:2": 3 / 2 };
const PAPER = { black: "#000", white: "#fff", cream: "#F3EDE1" };
const day = (t, short) => {
  const d = new Date(t), now = new Date();
  return d.toLocaleDateString("en-GB", { day: "numeric", month: short ? "short" : "long", ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}) });
};
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
function when(t) {
  const today = new Date(), y = new Date(today); y.setDate(y.getDate() - 1);
  if (sameDay(t, today)) return "today";
  if (sameDay(t, y)) return "yesterday";
  return day(t, true);
}
const titleOf = (r) => r.caption || day(r.created);
function tileEl(r) {
  let t = grid.querySelector(`.tile[data-id="${r.id}"]`);
  if (!t) {
    t = document.createElement("button");
    t.type = "button"; t.className = "tile"; t.dataset.id = r.id;
    t.innerHTML = `<span class="tile-art"><img alt="" draggable="false"></span><span class="tile-name"></span><span class="tile-meta"></span>`;
  }
  const ar = RATIO[r.format] || 3 / 4, img = t.querySelector("img"), url = coverURL(r);
  img.style.aspectRatio = String(ar);
  img.classList.toggle("tall", ar < 4 / 5); // the tile is 4:5: taller covers fill its height, the rest its width
  img.style.background = PAPER[r.paper] || "#000";
  if (url && img.getAttribute("src") !== url) img.src = url;
  if (!url) img.removeAttribute("src");
  const name = t.querySelector(".tile-name");
  name.textContent = titleOf(r);
  name.classList.toggle("hand", !!r.caption);
  return t;
}
export function mediaCount(n, videos = 0) {
  const count = (k, kind) => k ? `${k} ${kind}${k === 1 ? "" : "s"}` : "";
  return [count(n - videos, "photo"), count(videos, "video")].filter(Boolean).join(" · ");
}
function metaOf(r, list) {
  let m = mediaCount(r.n, r.videos);
  if (!sameDay(r.created, r.updated)) m += ` · edited ${when(r.updated)}`;
  else if (list.some((o) => o !== r && titleOf(o) === titleOf(r))) m += ` · ${new Date(r.created).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
  return m;
}
/* Tiles that move when one comes or goes glide to their new places (FLIP). */
function renderGrid() {
  const list = listed();
  const before = new Map([...grid.children].map((t) => [t.dataset.id, rectOf(t)]));
  const els = list.map((r) => {
    const t = tileEl(r);
    t.querySelector(".tile-meta").textContent = metaOf(r, list);
    t.setAttribute("aria-label", `${titleOf(r)}, ${metaOf(r, list)}${r.id === cur ? ", open" : ""}`);
    return t;
  });
  grid.replaceChildren(...els);
  $("#libEmpty").hidden = list.length > 0;
  for (const [id, c] of covers) if (!recs.has(id) && !(pending && pending.rec.id === id)) { URL.revokeObjectURL(c.url); covers.delete(id); }
  if (REDUCED || !open) return;
  for (const t of els) {
    const b = before.get(t.dataset.id), a = rectOf(t);
    if (!b) { t.animate([{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: EASE }); continue; }
    if (Math.abs(b.left - a.left) + Math.abs(b.top - a.top) > 1) t.animate([{ transform: `translate(${b.left - a.left}px,${b.top - a.top}px)` }, { transform: "none" }], { duration: 420, easing: EASE });
  }
}

/* Tap a collage to open it. Hold one (or right-click it, or press Delete) to delete it. */
function bindGrid() {
  let press = null;
  const cancel = () => { if (!press) return; clearTimeout(press.timer); press.t.classList.remove("holding"); };
  grid.addEventListener("pointerdown", (e) => {
    const t = e.target.closest(".tile");
    if (!t || e.button > 0) return;
    cancel();
    press = { t, x: e.clientX, y: e.clientY, fired: false };
    t.classList.add("holding"); // sinks while held
    press.timer = setTimeout(() => {
      press.fired = true; press.at = performance.now();
      t.classList.remove("holding");
      A.haptic(true);
      confirmDelete(t.dataset.id);
    }, 500);
  });
  grid.addEventListener("pointermove", (e) => { if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) cancel(); });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) grid.addEventListener(ev, cancel);
  // the finger that held a tile lifts over the sheet that came up: that click isn't a tap on the sheet
  let eat = 0;
  grid.addEventListener("pointerup", () => { if (press && press.fired) eat = performance.now() + 700; });
  addEventListener("click", (e) => { if (performance.now() < eat) { eat = 0; e.stopPropagation(); e.preventDefault(); } }, true);
  grid.addEventListener("click", (e) => {
    const t = e.target.closest(".tile");
    if (!t) return;
    if (press && press.t === t && press.fired) { press = null; return; }
    press = null;
    openCollage(t.dataset.id, { from: t });
  });
  grid.addEventListener("contextmenu", (e) => {
    const t = e.target.closest(".tile");
    if (!t) return;
    e.preventDefault();
    if (press && press.fired && performance.now() - press.at < 1000) return; // the hold got there first (a touch may send both)
    cancel();
    press = null; // a right click brings no click after it
    confirmDelete(t.dataset.id);
  });
}

/* ---------- moving between the editor and the library ---------- */
export async function show() {
  if (open || busy || !A || importing()) return;
  busy = true;
  try {
    const stage = $("#stage"), had = A.info().n > 0;
    await refresh(had);
    const r = recs.get(cur);
    setOpen(true);
    lib.hidden = false;
    lib.scrollTop = 0;
    lib.classList.remove("scrolled");
    renderGrid();
    const tile = had && grid.querySelector(`.tile[data-id="${cur}"] img`);
    const f = tile && r.cover ? await fly(coverURL(r), rectOf(stage), rectOf(tile)) : { el: null, done: Promise.resolve() };
    if (f.el) { tile.style.visibility = "hidden"; stage.style.visibility = "hidden"; }
    await frame();
    lib.classList.add("on");
    A.haptic();
    await f.done;
    if (tile) tile.style.visibility = "";
    stage.style.visibility = "";
    f.el?.remove();
    if (open) document.body.classList.add("lib-up"); // the editor behind stops drawing (and can't show round a sheet's push)
    if (COARSE && listed().length > 1) A.once("collage.hint.libhold", "Hold a collage to delete it.");
    else if (!COARSE) (grid.querySelector(".tile") || $("#libNew")).focus({ preventScroll: true }); // keys work in the library at once
  } finally { busy = false; }
}
async function hide(f) {
  const stage = $("#stage");
  document.body.classList.remove("lib-up");
  lib.classList.remove("on");
  setOpen(false);
  if (f) await f.done;
  else await wait(REDUCED ? 0 : 300);
  lib.hidden = true;
  if (f && f.el) {
    await settled();
    stage.style.visibility = "";
    if (!REDUCED) await f.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-out", fill: "forwards" }).finished.catch(() => {});
    f.el.remove();
  }
  stage.style.visibility = "";
}
// A tap while the library is still opening waits for it rather than being lost (one tap at a time).
let queued = false;
async function afterOpening() {
  if (!busy) return true;
  if (queued || !open) return false;
  queued = true;
  try { for (let i = 0; busy && i < 75; i++) await wait(40); } finally { queued = false; }
  return !busy && open;
}
/* Open a collage: from its tile in the library, or (agents) by id. */
export async function openCollage(id, { from } = {}) {
  if (!A || !recs.has(id) || (id !== cur && importing()) || !(await afterOpening())) return false;
  A.dismissHint?.("libhold");
  busy = true;
  try {
    const r = recs.get(id);
    from?.classList.add("opening");
    if (id !== cur) { await switchTo(id); await A.reopen(); }
    syncBtn();
    if (!open) return true;
    const stage = $("#stage"), img = from && from.querySelector("img");
    const f = img && img.getAttribute("src") ? await fly(img.src, rectOf(img), rectOf(stage)) : null;
    if (f && f.el) { img.style.visibility = "hidden"; stage.style.visibility = "hidden"; }
    A.haptic();
    await hide(f);
    if (img) img.style.visibility = "";
    if (!COARSE) btn.focus({ preventScroll: true });
    return true;
  } finally { from?.classList.remove("opening"); busy = false; }
}
/* A new collage. The open one is kept in the library. From the export sheet its preview files itself
   into the library button on the way. */
export async function fresh({ from } = {}) {
  if (!A || importing() || !(await afterOpening())) return;
  busy = true;
  try {
    A.flush();
    const had = A.info().n > 0;
    let f = null, img = null;
    if (from === "sheet" && had) {
      img = $("#sheetVideo").hidden ? $("#sheetImg") : $("#sheetVideo");
      btn.classList.remove("off");
      f = await fly($("#sheetImg").src, rectOf(img), restRect(btn), { fade: true });
      if (f.el) img.style.visibility = "hidden";
    }
    await leave();
    await startNew();
    await A.reopen();
    syncBtn();
    if (open) await hide(null);
    if (f) {
      await f.done;
      f.el?.remove();
      if (img) img.style.visibility = "";
      if (!REDUCED) btn.animate([{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(1)" }], { duration: 420, easing: EASE });
    }
    if (f) A.toast("Kept in your collages.", 4000, { label: "Show", run: () => show() });
  } finally { busy = false; }
}

/* ---------- deleting, with Undo ---------- */
async function confirmDelete(id) {
  const r = recs.get(id);
  if (!r || busy) return;
  const yes = await A.ask({
    title: "Delete this collage?",
    note: `Its ${mediaCount(r.n, r.videos).replace(" · ", " and ")} go${r.n === 1 ? "es" : ""} with it. The originals on your device aren't touched.`,
    yes: "Delete", no: "Keep it",
  });
  const tiles = () => [...grid.querySelectorAll(".tile")], at = tiles().findIndex((t) => t.dataset.id === id);
  if (yes) await remove(id);
  else if (pending && pending.until - Date.now() > 1200) A.toast("Deleted.", pending.until - Date.now(), { label: "Undo", run: () => undoDelete() }); // the sheet took the Undo away; give it back for as long as it still works
  if (!COARSE && open) requestAnimationFrame(() => {
    const all = tiles();
    (all.find((t) => t.dataset.id === id) || all[Math.min(Math.max(at, 0), all.length - 1)] || $("#libNew"))?.focus({ preventScroll: true });
  });
}
async function remove(id, { toast = true } = {}) {
  const r = recs.get(id);
  if (!r || busy || (id === cur && importing())) return false;
  busy = true;
  try {
    purge(); // only the last deletion can be undone
    const mine = id === cur;
    if (mine) { // the open collage: its state comes out of the working keys
      A.flush();
      await refresh(true);
      r.state = working(A.info().order);
    }
    recs.delete(id);
    pending = { rec: r, timer: setTimeout(purge, 8000), until: Date.now() + 8000 }; // before the reload below, whose sweep leaves its photos alone
    await dropRec(id);
    if (mine) { await startNew(); await A.reopen(); } // and a blank one takes its place
    renderGrid();
    syncBtn();
    A.haptic(true);
    if (toast) A.toast("Deleted.", 8000, { label: "Undo", run: () => undoDelete() });
    return true;
  } finally { busy = false; }
}
// its photos go once Undo can't bring it back (or, if the page closes first, in the next load's sweep)
function purge() {
  if (!pending) return;
  const { rec, timer } = pending;
  clearTimeout(timer);
  pending = null;
  const keep = new Set();
  for (const o of recs.values()) idsOf(o.state, keep);
  dropPhotos(new Set([...idsOf(rec.state)].filter((id) => !keep.has(id))));
  const c = covers.get(rec.id);
  if (c) { URL.revokeObjectURL(c.url); covers.delete(rec.id); }
}
async function undoDelete() {
  if (!pending) return false;
  const { rec, timer } = pending;
  clearTimeout(timer);
  pending = null;
  recs.set(rec.id, rec); // with its own dates, so it goes back where it was
  await saveRec(rec);
  renderGrid();
  if (!COARSE && open) requestAnimationFrame(() => grid.querySelector(`.tile[data-id="${rec.id}"]`)?.focus({ preventScroll: true }));
  syncBtn();
  A.haptic();
  return true;
}

/* ---------- for agents (app.mjs adds these to window.collage and the WebMCP tools) ---------- */
const about = (r) => ({ id: r.id, title: titleOf(r), caption: r.caption || "", photos: r.n, videos: r.videos || 0, format: r.format, created: new Date(r.created).toISOString(), updated: new Date(r.updated).toISOString(), open: r.id === cur });
const need = (id) => { if (!recs.has(id)) throw new Error(`No collage ${JSON.stringify(id)}. collage_list_collages gives the ids.`); return recs.get(id); };
const list = async () => { await ready; await refresh(false); return { open: cur, collages: listed().map(about) }; };
export const api = {
  listCollages: list,
  async openCollage({ id } = {}) {
    need(id);
    if (!(await openCollage(id))) throw new Error("Couldn't open it just now (photos are still coming in, or another collage is opening); try again.");
    return { open: cur, state: A.state() };
  },
  async newCollage() {
    if (busy || A.info().busy) throw new Error("Busy (photos are still coming in, or another collage is opening); try again.");
    await fresh();
    return { open: cur, state: A.state() };
  },
  async deleteCollage({ id, confirm } = {}) {
    need(id);
    if (confirm !== true) throw new Error("This deletes the collage and its photos. Pass confirm: true if the person asked for it.");
    if (busy || (id === cur && A.info().busy)) throw new Error("Busy (photos are still coming in, or another collage is opening); try again.");
    await remove(id, { toast: open });
    return { deleted: id, undo: "collage_undo_delete brings it back for 8 seconds", ...(await list()) };
  },
  async undoDelete() {
    if (!(await undoDelete())) throw new Error("Nothing to bring back: only the last deletion, for 8 seconds.");
    return list();
  },
};
const id = { type: "string", description: "the collage's id, from collage_list_collages" };
export const TOOLS = [
  ["collage_list_collages", "List the collages kept on this device, newest first: id, title (the caption, else the day it was made), photo count, format, created, updated, and which one is open. The other tools work on the open one.", { type: "object", properties: {} }, () => api.listCollages(), true],
  ["collage_open_collage", "Open another collage; the one that was open stays in the library as it was. Restores its photos, crops, style, caption and Undo.", { type: "object", properties: { id }, required: ["id"] }, (a) => api.openCollage(a)],
  ["collage_new_collage", "Start a new, empty collage with the same style. The open one is kept in the library (one with no photos isn't kept).", { type: "object", properties: {} }, () => api.newCollage()],
  ["collage_delete_collage", "Delete a collage and its photos from this device. Only when the person asked for it: pass confirm: true. Deleting the open one opens a new empty collage.", { type: "object", properties: { id, confirm: { type: "boolean" } }, required: ["id", "confirm"] }, (a) => api.deleteCollage(a)],
  ["collage_undo_delete", "Bring back the collage deleted last (within 8 seconds).", { type: "object", properties: {} }, () => api.undoDelete()],
];

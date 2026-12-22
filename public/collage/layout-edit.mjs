/* Your own layout: drag the lines between photos to resize them.

   The layout is a split tree (layout.mjs). Dragging a line trades space between the two things on
   either side of it, a photo or a block of photos, and nothing else moves, like the divider of an
   iPad split view. Once a line has moved the layout is the person's own: every split's shares are
   pinned (in 1/10000 units, whole numbers, so the tree survives the URL and localStorage exactly) and
   it's kept in the document as S.tree = { t, ids, base }:
     t     the tree, every split with a full `fixed` array (place() then uses those shares as they are)
     ids   the photo ids it was made for, in order, so it can follow a photo being removed or replaced
     base  the preset it came from (mode, variant, rows); choosing another one leaves it
   On a phone the lines can be dragged while the Layout pane is open and no photo is selected, so the
   collage's own gestures (tap, pan, hold to swap, pinch) are untouched the rest of the time; even
   then a touch on a photo stays the photo's unless it moves across a line (see "dragging a line").
   Layouts made this way can be kept in Your layouts and used again for the same number of photos. */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const UNIT = 10000; // a split's shares add up to this
const MIN = 0.08; // no photo gets thinner than this, as a fraction of the collage's short side
const SNAP = 6; // px: halves, thirds and lining up with another line pull this far
const EVEN = [[1, 2], [1, 3], [2, 3]];

/* ---------- the tree ---------- */
export const isLeaf = (n) => "leaf" in n;
export const leafCount = (n) => (isLeaf(n) ? 1 : n.kids.reduce((s, k) => s + leafCount(k), 0));
const aspectOf = (n, A) => {
  if (isLeaf(n)) return A[n.leaf];
  const as = n.kids.map((k) => aspectOf(k, A));
  return n.dir === "x" ? as.reduce((s, a) => s + a, 0) : 1 / as.reduce((s, a) => s + 1 / a, 0);
};

/* Whole numbers that add up to UNIT, as close to the fractions as they can be (largest remainder). */
function units(fr) {
  const sum = fr.reduce((s, f) => s + f, 0) || 1;
  const raw = fr.map((f) => (f / sum) * UNIT), out = raw.map(Math.floor);
  let left = UNIT - out.reduce((s, v) => s + v, 0);
  raw.map((r, j) => [r - out[j], j]).sort((a, b) => b[0] - a[0]).forEach(([, j]) => { if (left > 0) { out[j]++; left--; } });
  return out.map((v) => Math.max(1, v));
}

/* The shares a split's children get in place(): pinned ones as they are, the rest by aspect. */
function shares(node, A) {
  const fixed = node.fixed || [];
  if (node.kids.every((_, j) => fixed[j] != null)) { const s = fixed.reduce((a, b) => a + b, 0) || 1; return fixed.map((f) => f / s); }
  let fixedSum = 0, autoSum = 0;
  const auto = node.kids.map((k, j) => {
    if (fixed[j] != null) { fixedSum += fixed[j]; return 0; }
    const a = aspectOf(k, A), w = node.dir === "x" ? a : 1 / a;
    autoSum += w;
    return w;
  });
  const rest = Math.max(0, 1 - fixedSum);
  return node.kids.map((_, j) => (fixed[j] != null ? fixed[j] : (rest * auto[j]) / autoSum));
}

/* Pin every split at the shares it has now, so taking over a layout doesn't move anything. */
export function freeze(node, A) {
  if (isLeaf(node)) return { leaf: node.leaf };
  return { dir: node.dir, kids: node.kids.map((k) => freeze(k, A)), fixed: units(shares(node, A)) };
}

/* A copy with one split's two neighbouring shares changed. */
function withPair(node, path, j, a, b) {
  if (!path.length) { const fixed = node.fixed.slice(); fixed[j] = a; fixed[j + 1] = b; return { ...node, fixed }; }
  const kids = node.kids.slice();
  kids[path[0]] = withPair(kids[path[0]], path.slice(1), j, a, b);
  return { ...node, kids };
}

/* Take photo slots out (a photo was removed): the neighbour on the same line takes the space, so
   the rest of the layout stays where it is; a split left with one child becomes that child. */
export function removeSlots(node, slots) {
  const gone = new Set(slots), shift = (i) => i - slots.filter((s) => s < i).length;
  const cut = (n) => {
    if (isLeaf(n)) return gone.has(n.leaf) ? null : { leaf: shift(n.leaf) };
    const kids = [], fixed = [];
    let carry = 0; // a share left by a first child that went, for the next one that stays
    n.kids.forEach((k, j) => {
      const c = cut(k);
      if (c) { kids.push(c); fixed.push(n.fixed[j] + carry); carry = 0; }
      else if (fixed.length) fixed[fixed.length - 1] += n.fixed[j]; // the one before takes its share
      else carry += n.fixed[j];
    });
    if (!kids.length) return null;
    if (kids.length === 1) return kids[0];
    return { dir: n.dir, kids, fixed: units(fixed) };
  };
  return cut(node);
}

/* ---------- in the URL: tree=y5500*x5000*0.5000*1_.4500*x...__ ----------
   A leaf is its photo index; a split is x or y, then share*child for each child separated by
   dots, then _. Only characters URLSearchParams leaves alone, so the address stays readable. */
export function encode(n) {
  if (isLeaf(n)) return String(n.leaf);
  return n.dir + n.kids.map((k, j) => `${n.fixed[j]}*${encode(k)}`).join(".") + "_";
}
export function decode(s) {
  let i = 0;
  const num = () => { const m = /^\d+/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
  const node = () => {
    if (s[i] === "x" || s[i] === "y") {
      const dir = s[i++], kids = [], fixed = [];
      do { fixed.push(num()); if (s[i++] !== "*") throw 0; kids.push(node()); } while (s[i] === "." && ++i);
      if (s[i++] !== "_" || kids.length < 2 || fixed.some((f) => f < 1)) throw 0;
      return { dir, kids, fixed };
    }
    return { leaf: num() };
  };
  try {
    const t = node();
    return i === s.length && valid(t, leafCount(t)) ? t : null;
  } catch { return null; }
}
/* Every photo 0..n-1 exactly once, every split fully pinned. */
function valid(t, n) {
  const seen = new Set();
  const ok = (m) => (isLeaf(m) ? Number.isInteger(m.leaf) && m.leaf >= 0 && m.leaf < n && !seen.has(m.leaf) && seen.add(m.leaf)
    : (m.dir === "x" || m.dir === "y") && Array.isArray(m.kids) && m.kids.length >= 2 && Array.isArray(m.fixed) && m.fixed.length === m.kids.length && m.fixed.every((f) => f > 0) && m.kids.every(ok));
  return ok(t) && seen.size === n;
}

/* ---------- for agents: { split: "x" | "y", sizes: [fractions], kids: [...] }, a leaf is a photo index ---------- */
export function toJSON(n) {
  if (isLeaf(n)) return n.leaf;
  const s = n.fixed.reduce((a, b) => a + b, 0);
  return { split: n.dir, sizes: n.fixed.map((f) => +(f / s).toFixed(4)), kids: n.kids.map(toJSON) };
}
export function fromJSON(o, n) {
  const conv = (m) => {
    if (typeof m === "number") return { leaf: m };
    if (!m || typeof m !== "object" || !Array.isArray(m.kids)) throw new Error("Each node is a photo index or { split: \"x\" | \"y\", sizes: [...], kids: [...] }.");
    if (m.split !== "x" && m.split !== "y") throw new Error("split must be \"x\" (side by side) or \"y\" (stacked).");
    const sizes = m.sizes || m.kids.map(() => 1);
    if (sizes.length !== m.kids.length || sizes.some((v) => !(+v > 0))) throw new Error("sizes: one positive number per kid.");
    return { dir: m.split, kids: m.kids.map(conv), fixed: units(sizes.map(Number)) };
  };
  const t = conv(o);
  if (!valid(t, n)) throw new Error(`The tree must use each photo index 0–${n - 1} exactly once, and every split needs 2 or more kids.`);
  return t;
}

/* ---------- geometry ---------- */
/* Every split with its rect and its children's spans, the same arithmetic as place(). */
function splits(node, r, g, out = [], path = []) {
  if (isLeaf(node)) return out;
  const n = node.kids.length, horiz = node.dir === "x";
  const along = horiz ? r.w : r.h, avail = Math.max(0, along - g * (n - 1));
  const sum = node.fixed.reduce((a, b) => a + b, 0);
  let pos = horiz ? r.x : r.y;
  const kids = node.kids.map((k, j) => {
    const len = (avail * node.fixed[j]) / sum, kr = horiz ? { x: pos, y: r.y, w: len, h: r.h } : { x: r.x, y: pos, w: r.w, h: len };
    const o = { r: kr, start: pos, len };
    pos += len + g;
    return o;
  });
  out.push({ node, path, r, horiz, avail, sum, kids });
  node.kids.forEach((k, j) => splits(k, kids[j].r, g, out, [...path, j]));
  return out;
}
/* The rect of every photo in a fully pinned tree (place() for thumbnails, without the aspects). */
function rects(node, r, g, out = []) {
  if (isLeaf(node)) { out.push(r); return out; }
  const horiz = node.dir === "x", avail = Math.max(0, (horiz ? r.w : r.h) - g * (node.kids.length - 1)), sum = node.fixed.reduce((a, b) => a + b, 0);
  let pos = horiz ? r.x : r.y;
  node.kids.forEach((k, j) => {
    const len = (avail * node.fixed[j]) / sum;
    rects(k, horiz ? { x: pos, y: r.y, w: len, h: r.h } : { x: r.x, y: pos, w: r.w, h: len }, g, out);
    pos += len + g;
  });
  return out;
}

/* The least a subtree can be along an axis: each photo MIN, plus the gutters between them. */
function least(node, horiz, min, g) {
  if (isLeaf(node)) return min;
  const ls = node.kids.map((k) => least(k, horiz, min, g));
  return (node.dir === "x") === horiz ? ls.reduce((a, b) => a + b, 0) + g * (ls.length - 1) : Math.max(...ls);
}

/* ---------- the editor ---------- */
export function createEditor(ctx) {
  const { S, stage, render, haptic } = ctx;
  const layer = document.createElement("div");
  layer.className = "splits";
  layer.innerHTML = '<div class="split-guide" aria-hidden="true"></div><b class="split-tag" aria-hidden="true"></b>';
  stage.appendChild(layer);
  const guide = layer.querySelector(".split-guide"), tag = layer.querySelector(".split-tag");
  let drag = null, on = false;

  const baseKey = () => JSON.stringify([S.mode, S.variant, S.counts]);
  // the photos' area: the whole collage less its frame, and less the caption's chin when there is one
  const canvas = () => { const W = 1000, H = W / ctx.ratio(), f = (S.frame / 100) * W, chin = ctx.chin ? ctx.chin() : 0; return { W, H, g: (S.gutter / 100) * W, root: { x: f, y: f, w: W - 2 * f, h: H - 2 * f - chin } }; };

  /* The hand-made tree, if it fits the photos there are now. */
  const tree = () => (S.tree && S.photos.length >= 2 && leafCount(S.tree.t) === S.photos.length ? S.tree.t : null);

  /* Called at the top of every render: keep the layout in step with the photos and the presets. */
  function prune() {
    const T = S.tree;
    if (!T) return;
    if (ctx.booting() && !S.photos.length) return; // the photos aren't back yet
    const ids = S.photos.map((p) => p.id), n = ids.length, base = baseKey();
    if (n < 2) { S.tree = null; return; }
    if (!T.ids) { S.tree = leafCount(T.t) === n ? { ...T, ids, base } : null; return; } // from the URL
    const same = ids.length === T.ids.length && ids.every((id, i) => id === T.ids[i]);
    if (same) { if (T.base !== base) S.tree = null; return; } // a preset was chosen
    const gone = T.ids.filter((id) => !ids.includes(id)), added = ids.filter((id) => !T.ids.includes(id));
    if (!added.length && !gone.length) S.tree = { ...T, ids, base }; // reordered: the photos trade places, the layout stays
    else if (added.length === 1 && gone.length === 1 && n === T.ids.length) S.tree = { ...T, ids, base }; // replaced
    else if (!added.length) { const t = removeSlots(T.t, gone.map((id) => T.ids.indexOf(id))); S.tree = t && leafCount(t) === n ? { t, ids, base } : null; }
    else S.tree = null; // photos were added: back to the automatic layout (Undo brings this one back)
  }

  const active = () => S.photos.length >= 2 && !S.selected && (ctx.sheet.matches ? S.tab === "layout" : true);

  /* Called at the end of every render: draw a grabber on every line, show Reset instead of Shuffle. */
  function sync() {
    const mine = !!tree();
    ctx.resetBtn.hidden = !mine;
    if (mine) ctx.shuffleBtn.hidden = true; // Reset takes its place; nothing else in the pane moves, so the collage never resizes under the finger
    on = active() || !!drag;
    layer.classList.toggle("on", on);
    if (drag) return; // the one being dragged positions itself, and the pane waits for the finger to lift
    yours();
    if (on) draw();
  }

  /* ---------- your layouts: saved on this device, offered again for the same number of photos ----------
     One row in the Layout pane, always the same height so the collage never jumps: a note saying
     what to do until there's something to keep, then your saved layouts (drawn at the collage's
     format) and Save while the one on screen isn't kept yet. Tap one to use it; hold one to remove it. */
  const KEY = "collage.layouts", KEEP = 24;
  let rawSaved = null, saved = [];
  const all = () => {
    let raw = "[]";
    try { raw = localStorage.getItem(KEY) || "[]"; } catch {}
    if (raw !== rawSaved) {
      rawSaved = raw;
      try { saved = JSON.parse(raw).map((c) => (typeof c === "string" ? { c, t: decode(c) } : null)).filter((x) => x && x.t); } catch { saved = []; }
    }
    return saved;
  };
  const store = (codes) => { try { localStorage.setItem(KEY, JSON.stringify(codes.slice(0, KEEP))); } catch {} };
  const forCount = (n) => all().filter((x) => leafCount(x.t) === n);

  function thumb(t) {
    const ar = ctx.ratio(), W = 100, H = W / ar, h = 36, w = Math.round(h * ar);
    const cells = rects(t, { x: 0, y: 0, w: W, h: H }, 3.2).map((r) => `<rect x="${r.x.toFixed(2)}" y="${r.y.toFixed(2)}" width="${r.w.toFixed(2)}" height="${r.h.toFixed(2)}"/>`).join("");
    return `<svg viewBox="0 0 ${W} ${H.toFixed(2)}" width="${w}" height="${h}" aria-hidden="true">${cells}</svg>`;
  }
  /* The row is there only when it has something in it: a layout you made, or ones you kept for this many
     photos. (How to make one is a one-time hint when the Layout pane first opens.) It can only appear when
     a drag ends, never under the finger; if the pane then scrolls, it scrolls to show it. */
  let reveal = false;
  function yours() {
    const n = S.photos.length, box = ctx.yours, field = ctx.yoursField;
    const cur = n >= 2 ? tree() : null, code = cur && encode(cur), list = n >= 2 ? forCount(n) : [];
    const was = field.hidden;
    field.hidden = !cur && !list.length;
    if (field.hidden) { reveal = false; if (box.dataset.html) { box.innerHTML = ""; box.dataset.html = ""; } return; }
    if (was && reveal && on) {
      const smooth = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      if (ctx.sheet.matches) {
        // on a phone the row is the pane's bottom one, next to the toolbar: keep the pane anchored there
        const b = field.closest(".sheet-body");
        if (b) { b._atBottom = true; requestAnimationFrame(() => { if (b.scrollHeight > b.clientHeight) b.scrollTo({ top: b.scrollHeight, behavior: smooth }); }); }
      } else requestAnimationFrame(() => field.scrollIntoView({ block: "nearest", behavior: smooth }));
    }
    reveal = false;
    const html = list.map((x, i) => `<button type="button" class="yours-tile" data-code="${x.c}" aria-pressed="${x.c === code}" aria-label="Your layout ${i + 1}" title="Hold to remove">${thumb(x.t)}</button>`).join("") +
        (cur && !list.some((x) => x.c === code) ? '<button type="button" class="btn quiet yours-save" data-save>Save</button>' : "");
    if (box.dataset.html !== html) { box.innerHTML = html; box.dataset.html = html; }
  }
  function save() {
    const cur = tree();
    if (!cur) return false;
    const code = encode(cur);
    store([code, ...all().map((x) => x.c).filter((c) => c !== code)]);
    return true;
  }
  function use(code) {
    const t = decode(code);
    if (!t || leafCount(t) !== S.photos.length) return;
    S.tree = { t, ids: S.photos.map((p) => p.id), base: baseKey() };
  }
  function forget(code) {
    const codes = all().map((x) => x.c), at = codes.indexOf(code);
    if (at < 0) return;
    store(codes.filter((c) => c !== code));
    haptic(true);
    render();
    let undone = false;
    ctx.toast("Removed from your layouts", 4000, { label: "Undo", run: () => { if (undone || all().some((x) => x.c === code)) return; undone = true; const now = all().map((x) => x.c); now.splice(at, 0, code); store(now); haptic(); render(); } });
  }
  {
    const box = ctx.yours;
    let hold = null, eatUntil = 0; // { id, x, y, timer, code, fired }
    box.addEventListener("click", (e) => {
      if (!ctx.inBody(e)) return;
      if ((hold && hold.fired) || performance.now() < eatUntil) return; // the lift after a hold that removed a tile; Save may now be under the finger
      if (e.target.closest("[data-save]")) { if (save()) { haptic(); render(); } return; }
      const b = e.target.closest(".yours-tile");
      if (!b || b.getAttribute("aria-pressed") === "true") return;
      if (hold && hold.fired) return;
      haptic();
      use(b.dataset.code);
      render();
    });
    box.addEventListener("pointerdown", (e) => {
      const b = e.target.closest(".yours-tile");
      if (!b || e.button > 0) return;
      hold = { id: e.pointerId, x: e.clientX, y: e.clientY, code: b.dataset.code, fired: false };
      hold.timer = setTimeout(() => { if (hold) { hold.fired = true; eatUntil = performance.now() + 700; forget(hold.code); } }, 550);
    });
    const drop = () => { if (hold) { clearTimeout(hold.timer); if (hold.fired) eatUntil = performance.now() + 450; } setTimeout(() => { hold = null; }, 0); };
    box.addEventListener("pointermove", (e) => { if (hold && !hold.fired && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 8) { clearTimeout(hold.timer); hold = null; } });
    box.addEventListener("pointerup", drop);
    box.addEventListener("pointercancel", drop);
    // a right click removes too; on touch the hold above already did
    box.addEventListener("contextmenu", (e) => { const b = e.target.closest(".yours-tile"); e.preventDefault(); if (b && !hold) forget(b.dataset.code); });
  }

  function gutters() {
    const t = tree() || ctx.solve().tree;
    if (!t || isLeaf(t)) return [];
    const { g, root } = canvas(), A = ctx.aspects();
    const frozen = tree() ? t : freeze(t, A);
    const out = [];
    for (const s of splits(frozen, root, g)) {
      for (let j = 0; j < s.kids.length - 1; j++) {
        const at = s.kids[j].start + s.kids[j].len + g / 2;
        out.push({ key: `${s.path.join("-")}:${j}`, s, j, at, from: s.horiz ? s.r.y : s.r.x, to: s.horiz ? s.r.y + s.r.h : s.r.x + s.r.w });
      }
    }
    return out;
  }

  function draw() {
    const { W, H } = canvas(), keep = new Set(), sr = stage.getBoundingClientRect();
    for (const q of gutters()) {
      keep.add(q.key);
      let el = layer.querySelector(`.split[data-k="${q.key}"]`);
      if (!el) {
        el = document.createElement("div");
        el.className = `split ${q.s.horiz ? "v" : "h"}`;
        el.dataset.k = q.key;
        el.setAttribute("role", "separator");
        el.setAttribute("aria-orientation", q.s.horiz ? "vertical" : "horizontal");
        el.setAttribute("aria-label", q.s.horiz ? "Line between photos, drag sideways to resize" : "Line between photos, drag up or down to resize");
        if (!ctx.coarse) el.tabIndex = 0;
        el.innerHTML = "<i></i>";
        layer.appendChild(el);
      }
      el.classList.toggle("v", q.s.horiz); el.classList.toggle("h", !q.s.horiz);
      const a = q.s.node.fixed[q.j], b = q.s.node.fixed[q.j + 1];
      el.setAttribute("aria-valuenow", String(Math.round((a / (a + b)) * 100)));
      el.setAttribute("aria-valuetext", `${Math.round((a / (a + b)) * 100)} to ${Math.round((b / (a + b)) * 100)}`);
      // the ends are inset, so where a line meets another the one running through wins
      const pct = (v, D) => `${((v / D) * 100).toFixed(4)}%`;
      const D = q.s.horiz ? H : W, len = `calc(${pct(q.to - q.from, D)} - 28px)`, from = `calc(${pct(q.from, D)} + 14px)`;
      el.classList.toggle("short", ((q.to - q.from) / D) * (q.s.horiz ? sr.height : sr.width) < 48);
      if (q.s.horiz) Object.assign(el.style, { left: pct(q.at, W), top: from, height: len, width: "", right: "" });
      else Object.assign(el.style, { top: pct(q.at, H), left: from, width: len, height: "" });
    }
    for (const el of layer.querySelectorAll(".split")) if (!keep.has(el.dataset.k)) el.remove();
  }

  /* ---------- dragging a line ----------
     A touch near a line still belongs to the photo under it at first, so tapping, holding to swap
     and pinching work right up to the edge, even in a narrow photo. It becomes the line's only once
     it moves across the line (sideways for a line that runs up and down), within the first moments;
     at a corner where two lines meet, the direction picks the line. A touch on the grabber, or in the
     gutter itself (no photo under it), is the line's at once, like a handle: holding it never lifts
     the photo. */
  /* px either side of a line a touch can be: 44px across on touch, but on a photo never more than
     30% of it, so the middle of even a narrow photo is always the photo's (to pan it, hold it, tap it) */
  const reach = (cell, horiz) => Math.min(ctx.coarse ? 22 : 6, cell ? 0.3 * (horiz ? cell.width : cell.height) : Infinity);
  function near(x, y, cell) {
    const sr = stage.getBoundingClientRect(), { W, H } = canvas(), kx = sr.width / W, ky = sr.height / H;
    const out = [];
    for (const q of gutters()) {
      const d = q.s.horiz ? Math.abs(x - sr.left - q.at * kx) : Math.abs(y - sr.top - q.at * ky);
      const along = q.s.horiz ? (y - sr.top) / ky : (x - sr.left) / kx;
      const r = reach(cell, q.s.horiz);
      const grip = d <= Math.min(14, r) && Math.abs(along - (q.from + q.to) / 2) * (q.s.horiz ? ky : kx) <= 22; // on the grabber itself
      if (d <= r && along >= q.from && along <= q.to) out.push({ q, d, grip });
    }
    return out.sort((a, b) => a.d - b.d);
  }

  let cand = null; // a touch near a line that hasn't moved enough to say what it is
  let quiet = -Infinity; // (not 0: performance.now() starts at the page load) the click that follows a drag isn't a tap around the collage (which closes the pane)

  const grab = (q, e, x0 = e.clientX, y0 = e.clientY) => {
    drag = { el: layer.querySelector(`.split[data-k="${q.key}"]`), q, pid: e.pointerId, x0, y0, t0: e.timeStamp, touch: e.pointerType !== "mouse", snap: null, edge: false, pending: true };
    drag.el?.classList.add("on"); // pressed: the grabber grows and the line shows
    try { stage.setPointerCapture(e.pointerId); } catch {}
  };
  // a touch near a line that turned out to be going across it
  function claim(e, q) {
    const c = cand;
    cand = null;
    // the photo under the finger lets go: no tap, no hold, no pan
    c.target.dispatchEvent(new PointerEvent("pointercancel", { pointerId: c.pid, pointerType: e.pointerType, bubbles: true }));
    grab(q, e, c.x0, c.y0);
    drag.pending = false;
    start(); // the line catches up with the finger and stays under it
  }

  function start() {
    ctx.dismissHint?.("lines");
    const d = drag, A = ctx.aspects();
    // the first move takes the layout over: pinned at what's on screen, so nothing jumps
    if (!tree()) S.tree = { t: freeze(ctx.solve().tree, A), ids: S.photos.map((p) => p.id), base: baseKey() };
    d.tree0 = S.tree;
    const { W, H, g, root } = canvas();
    const s = splits(S.tree.t, root, g).find((x) => x.path.join("-") === d.q.s.path.join("-"));
    const px = stage.getBoundingClientRect()[d.q.s.horiz ? "width" : "height"] / (d.q.s.horiz ? W : H); // screen px per canvas unit
    const a0 = s.node.fixed[d.q.j], b0 = s.node.fixed[d.q.j + 1], pair = a0 + b0;
    const k = s.avail / s.sum; // canvas units per share unit
    const min = MIN * Math.min(W, H);
    const lo = least(s.node.kids[d.q.j], s.horiz, min, g) / k, hi = pair - least(s.node.kids[d.q.j + 1], s.horiz, min, g) / k;
    // where it can snap, in share units of the left (or top) neighbour
    const pairStart = s.kids[d.q.j].start, targets = [];
    for (const [p, r] of EVEN) targets.push({ a: (pair * p) / r, label: `${p}/${r}` });
    for (const o of gutters()) {
      if (o.s.horiz !== s.horiz || o.key === d.q.key) continue;
      targets.push({ a: (o.at - g / 2 - pairStart) / k, at: o.at, label: "" });
    }
    // past the limits it gives a little, never more than half the smallest photo
    const give = (min * 0.5) / k;
    Object.assign(d, { s, a0, pair, k, px, give, lo: Math.min(lo, a0), hi: Math.max(hi, a0), targets: targets.filter((t) => t.a > lo - 1e-6 && t.a < hi + 1e-6) });
    d.el?.classList.add("on");
    layer.classList.add("drag");
    stage.classList.add("live"); // no easing while the finger moves; History waits for it too
  }
  // iOS's rubber band: the further past the end, the less it follows, up to `give`
  const band = (a, lo, hi, give) => {
    const r = (over) => give * (1 - 1 / ((over * 0.55) / give + 1));
    return a < lo ? lo - r(lo - a) : a > hi ? hi + r(a - hi) : a;
  };

  function move(e) {
    const d = drag;
    const delta = (d.s.horiz ? e.clientX - d.x0 : e.clientY - d.y0) / d.px / d.k; // share units
    let a = d.a0 + delta;
    let snap = null;
    if (a >= d.lo && a <= d.hi) {
      for (const t of d.targets) if (Math.abs(t.a - a) * d.k * d.px < SNAP && (!snap || Math.abs(t.a - a) < Math.abs(snap.a - a))) snap = t;
      if (snap) a = snap.a;
    }
    const edge = a < d.lo || a > d.hi;
    if ((snap && snap !== d.snap) || (edge && !d.edge)) haptic();
    d.snap = snap; d.edge = edge;
    a = band(a, d.lo, d.hi, d.give);
    set(a);
    show(snap);
  }

  function set(a) {
    const d = drag;
    d.a = a;
    S.tree = { ...d.tree0, t: withPair(d.tree0.t, d.s.path, d.q.j, a, d.pair - a) };
    render();
    place(a);
  }
  // the grabber rides with its line
  function place(a) {
    const d = drag, { W, H, g } = canvas();
    const at = d.s.kids[d.q.j].start + a * d.k + g / 2;
    if (!d.el) return;
    if (d.s.horiz) d.el.style.left = `${((at / W) * 100).toFixed(4)}%`; else d.el.style.top = `${((at / H) * 100).toFixed(4)}%`;
  }
  function show(snap) {
    const d = drag, { W, H } = canvas();
    guide.className = `split-guide ${d.s.horiz ? "v" : "h"}${snap && snap.at != null ? " on" : ""}`;
    if (snap && snap.at != null) guide.style[d.s.horiz ? "left" : "top"] = `${((snap.at / (d.s.horiz ? W : H)) * 100).toFixed(4)}%`;
    tag.textContent = snap ? snap.label : "";
    tag.classList.toggle("on", !!(snap && snap.label));
    if (snap && snap.label && d.el) {
      const r = d.el.querySelector("i").getBoundingClientRect(), sr = stage.getBoundingClientRect();
      tag.style.left = `${r.left + r.width / 2 - sr.left}px`; tag.style.top = `${r.top + r.height / 2 - sr.top}px`;
      tag.classList.toggle("h", !d.s.horiz);
    }
  }

  function end(cancel, e) {
    const d = drag;
    drag = null;
    quiet = performance.now();
    d.el?.classList.remove("on");
    if (d.pending) {
      // pressed, never moved: nothing changed; a quick tap is a tap on the photo under it
      if (!cancel && e && e.timeStamp - d.t0 < 300) {
        const cell = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.matches?.(".cell[data-id]:not(.skeleton)"));
        if (cell) ctx.select(cell.dataset.id);
      }
      return;
    }
    layer.classList.remove("drag");
    guide.classList.remove("on"); tag.classList.remove("on");
    stage.classList.remove("live"); // springs back inside the limits with the cells' own easing
    if (cancel) { S.tree = d.tree0; render(); return; }
    commit(d, d.a ?? d.a0);
  }
  // settle inside the limits, in whole share units, so the tree saves and loads exactly
  function commit(d, a) {
    a = clamp(Math.round(clamp(a, d.lo, d.hi)), 1, d.pair - 1);
    S.tree = { ...d.tree0, t: withPair(d.tree0.t, d.s.path, d.q.j, a, d.pair - a) };
    reveal = true;
    render();
  }

  // Capture phase on the stage: these run before the collage's own gestures (on the document) see the event.
  stage.addEventListener("pointerdown", (e) => {
    if (drag) { e.stopPropagation(); return; } // holding a line, another finger is ignored, as with the system's own dividers
    if (cand) { cand = null; return; } // a second finger near a line: it's a pinch, the photo's
    if (!on || e.button > 0) return;
    const photo = e.target.closest(".cell[data-id]:not(.skeleton)"), onPhoto = !!photo;
    const hits = near(e.clientX, e.clientY, photo && photo.getBoundingClientRect());
    if (!hits.length) return;
    // on the grabber or in the gutter: the line's from the start; the photo never hears of it
    if (hits[0].grip || !onPhoto) { e.stopPropagation(); grab(hits[0].q, e); return; }
    cand = { pid: e.pointerId, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, hits, onPhoto, target: e.target, touch: e.pointerType !== "mouse" };
  }, true);
  stage.addEventListener("pointermove", (e) => {
    if (drag && e.pointerId === drag.pid) {
      e.stopPropagation();
      if (drag.pending) {
        if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < (drag.touch ? 6 : 3)) return;
        drag.pending = false;
        start();
      }
      move(e);
      return;
    }
    if (!cand || e.pointerId !== cand.pid) return;
    const dx = e.clientX - cand.x0, dy = e.clientY - cand.y0;
    if (Math.hypot(dx, dy) < (cand.touch ? 6 : 3)) return;
    if (e.timeStamp - cand.t0 > 300) { cand = null; return; } // held still first: that's the photo being picked up
    const across = Math.abs(dx) >= Math.abs(dy); // sideways: a line that runs up and down
    const hit = cand.hits.find((h) => h.q.s.horiz === across);
    if (!hit) { cand = null; return; } // moving along the line: that's the photo
    e.stopPropagation();
    claim(e, hit.q);
    move(e);
  }, true);
  const up = (e, cancel) => {
    if (cand && e.pointerId === cand.pid) cand = null;
    if (drag && e.pointerId === drag.pid && e.isTrusted) end(cancel, e);
  };
  stage.addEventListener("pointerup", (e) => up(e, false), true);
  stage.addEventListener("pointercancel", (e) => up(e, true), true);
  stage.addEventListener("click", (e) => { if (performance.now() - quiet < 500) e.stopPropagation(); }, true);

  // with a mouse, the cursor and the grabber say a line can be moved
  let hover = null;
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || drag || e.buttons) return;
    const h = on ? near(e.clientX, e.clientY, e.target.closest(".cell[data-id]")?.getBoundingClientRect())[0] : null, el = h ? layer.querySelector(`.split[data-k="${h.q.key}"]`) : null;
    if (el === hover) return;
    hover?.classList.remove("hover");
    hover = el;
    el?.classList.add("hover");
    stage.style.cursor = h ? (h.q.s.horiz ? "col-resize" : "row-resize") : "";
  });
  stage.addEventListener("pointerleave", () => { hover?.classList.remove("hover"); hover = null; stage.style.cursor = ""; });

  // with a keyboard: arrows move the focused line by 1% of its pair (10% with Shift)
  layer.addEventListener("keydown", (e) => {
    const el = e.target.closest(".split"), dir = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    const q = el && gutters().find((x) => x.key === el.dataset.k);
    if (!q || !dir || drag) return;
    if (q.s.horiz !== (e.key === "ArrowLeft" || e.key === "ArrowRight")) return; // only the arrows across the line move it
    e.preventDefault();
    drag = { el, q, pid: -1, x0: 0, y0: 0 };
    start();
    const d = drag;
    drag = null; layer.classList.remove("drag"); el.classList.remove("on"); stage.classList.remove("live");
    commit(d, d.a0 + dir * d.pair * (e.shiftKey ? 0.1 : 0.01));
    haptic();
    layer.querySelector(`.split[data-k="${q.key}"]`)?.focus({ preventScroll: true });
  });

  ctx.resetBtn.addEventListener("click", (e) => {
    if (!ctx.inBody(e) || !S.tree) return;
    S.tree = null;
    haptic();
    render();
  });

  return {
    prune, sync, tree,
    save() { if (!save()) throw new Error("Only a layout made by hand can be saved: drag a line, or set one with collage_set_layout, first."); render(); },
    reset() { S.tree = null; },
    /* for agents */
    describe() {
      const t = tree() || (ctx.solve().tree && freeze(ctx.solve().tree, ctx.aspects()));
      return { custom: !!tree(), tree: t ? toJSON(t) : null, savedLayouts: forCount(S.photos.length).map((x) => toJSON(x.t)) };
    },
    set(json) {
      if (json == null) { S.tree = null; return; }
      if (S.photos.length < 2) throw new Error("A layout needs 2 or more photos.");
      S.tree = { t: fromJSON(json, S.photos.length), ids: S.photos.map((p) => p.id), base: baseKey() };
    },
  };
}

/* Caption: one handwritten line on a Polaroid chin.

   With a caption the collage grows a chin: a deeper band of paper under the photos (17% of the short
   side, carved out of the photo area so the format stays exact). The line is written in Collage Hand,
   Caveat rebuilt so its three forms of every letter sit at fixed codepoints (fonts/collage-hand.woff2,
   scripts/collage-hand-font.py), and drawn glyph by glyph on a canvas with a little seeded jitter:
   the k-th time a letter appears it takes the next form, and every glyph gets its own small rotation,
   baseline, size, spacing and pen pressure, on a line that wanders and runs slightly uphill. The same
   drawCaption() draws the screen, the preview and the export (up to 8K, in strips), so they match.

   Editing is in place: a real <input> lies over the chin with its text invisible, so the caret,
   selection, autocorrect and dictation are the system's own while the handwriting redraws under it on
   every keystroke. The collage rises above the keyboard (visualViewport). Return, Done or a tap
   outside finishes; Esc puts the old text back. The app turns one finished edit into one Undo step. */

const FAMILY = "Collage Hand";
const FONT_URL = "/collage/fonts/collage-hand.woff2?v=1";
export const CHIN = 0.17; // the chin, as a share of the collage's short side
const EM = 0.085; // the writing's size, the same
const PAD = 0.06; // room at either end of the line, the same
export const MAX_LEN = 48;
const INK = { black: "#F2EFE7", white: "#24222B", cream: "#24222B" }; // a paint pen on black, a fine marker on white
export const inkOf = (paper) => INK[paper] || INK.white;
const PLACEHOLDER = "Write something";

/* ---------- the font: loaded once, and checked to be the one the canvas really draws with ---------- */
let face = null, readyP = null, fontOK = false;
export function handReady() {
  if (readyP) return readyP;
  if (!face) { face = new FontFace(FAMILY, `url("${FONT_URL}") format("woff2")`, { display: "swap" }); document.fonts.add(face); }
  readyP = face.load().then(async () => {
    const c = document.createElement("canvas").getContext("2d");
    for (let i = 0; i < 20; i++) {
      c.font = `40px "${FAMILY}", monospace`;
      const a = c.measureText("mmmmiiii").width;
      c.font = "40px monospace";
      if (Math.abs(a - c.measureText("mmmmiiii").width) > 1) { fontOK = true; return; }
      await new Promise((r) => requestAnimationFrame(r)); // WebKit can need a frame before a canvas uses a new face
    }
    throw new Error("caption font not usable");
  });
  readyP.catch(() => { readyP = null; });
  return readyP;
}
export const handLoaded = () => fontOK;

/* ---------- seeded randomness: the same caption looks the same everywhere, every time ---------- */
function h32(...xs) {
  let h = 2166136261;
  for (const x of xs) {
    for (const ch of String(x)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
    h ^= 0x9e; h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry32(a) {
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const tri = (r) => (r() + r() + r() - 1.5) / 1.5; // −1…1, most of it near 0
export const newSeed = () => (crypto.getRandomValues(new Uint32Array(1))[0] || 1);
export const clean = (s) => {
  let out = "";
  for (const g of graphemes(String(s || "").replace(/\s+/g, " ").trim())) { if (out.length + g.length > MAX_LEN) break; out += g; }
  return out;
};

/* ---------- the line, laid out once per text in em ---------- */
const seg = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const graphemes = (s) => (seg ? Array.from(seg.segment(s), (x) => x.segment) : Array.from(s));
const alt = (c, k) => String.fromCharCode(0xE000 + k * 0x100 + c.charCodeAt(0)); // fonts/collage-hand.woff2's forms
let mctx = null;
const layouts = new Map();
function layoutOf(text, seed) {
  const key = `${seed}\u0000${text}`;
  let lay = layouts.get(key);
  if (lay) return lay;
  const seen = new Map(), glyphs = [];
  for (const ch of graphemes(text.normalize("NFC"))) {
    let g = ch, k;
    if (/^[A-Za-z]$/.test(ch)) {
      // the k-th time a letter appears it takes the next of its three forms
      const l = ch.toLowerCase();
      k = seen.get(l) ?? h32(seed, l) % 3;
      seen.set(l, k + 1);
      if (k % 3) g = alt(ch, k % 3);
    } else { k = seen.get(ch) ?? 0; seen.set(ch, k + 1); }
    glyphs.push({ ch, g, key: `${ch}${k}` });
  }
  mctx ||= document.createElement("canvas").getContext("2d");
  mctx.font = `100px "${FAMILY}", sans-serif`;
  let acc = "";
  for (const o of glyphs) { o.x = mctx.measureText(acc).width / 100; acc += o.g; } // prefix widths keep the kerning
  lay = { glyphs, width: mctx.measureText(acc).width / 100 };
  if (fontOK) { // measured with a fallback face it's only good for this once
    if (layouts.size > 40) layouts.clear();
    layouts.set(key, lay);
  }
  return lay;
}

/* ---------- geometry, in collage units (W × H, frame in % of W) ---------- */
export const chinOf = (W, H, open) => (open ? CHIN * Math.min(W, H) : 0);
// the paper below the photos: the bottom frame plus the chin
export const bandOf = (W, H, frame, open) => (open ? (frame / 100) * W + chinOf(W, H, true) : 0);
function lineGeom(W, H, spec, lay) {
  const s = Math.min(W, H), f = (spec.frame / 100) * W, chin = CHIN * s;
  const col = W - 2 * f - 2 * PAD * s, em0 = EM * s;
  const em = lay.width > 0 ? em0 * Math.min(1, col / (lay.width * em0)) : em0; // a long line shrinks until it fits
  const line = mulberry32(h32(spec.seed, "line"));
  const tilt = ((-1.2 + tri(line) * 0.9) * Math.PI) / 180; // slightly uphill
  const xoff = tri(line) * 0.02 * s; // never quite centred
  const p1 = line() * 6.2832, p2 = line() * 6.2832;
  const cx = W / 2 + xoff, cy = H - (f + chin) / 2 + 0.2525 * em; // baseline: x-height and caps centred on the chin
  return { em, cx, cy, tilt, p1, p2, left: cx - (lay.width * em) / 2, f };
}

/* Emoji keep their colour unless the look is black and white: then they're drawn through a grey copy
   (made once per glyph and size), since a canvas filter isn't everywhere yet. */
const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
const greys = new Map();
function greyGlyph(g, px) {
  const key = `${g}\u0000${px}`;
  let c = greys.get(key);
  if (c) return c;
  c = document.createElement("canvas");
  const x = c.getContext("2d", { willReadFrequently: true }), font = `${px}px "${FAMILY}", sans-serif`;
  x.font = font;
  const pad = Math.ceil(px * 0.3);
  c.width = Math.max(1, Math.ceil(x.measureText(g).width) + 2 * pad);
  c.height = Math.ceil(px * 1.4) + 2 * pad;
  c.base = pad + Math.round(px * 1.1); c.pad = pad;
  x.font = font; x.textBaseline = "alphabetic";
  x.fillText(g, pad, c.base);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = Math.round(0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2]);
  x.putImageData(d, 0, 0);
  if (greys.size > 96) greys.clear();
  greys.set(key, c);
  return c;
}

/* Draw the caption into ctx, whose user space is the collage at W × H. */
export function drawCaption(ctx, W, H, spec, { alpha = 1 } = {}) {
  if (!spec.text || !fontOK) return;
  const lay = layoutOf(spec.text, spec.seed), G = lineGeom(W, H, spec, lay), em = G.em;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = ctx.strokeStyle = inkOf(spec.paper);
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
  ctx.font = `${em}px "${FAMILY}", sans-serif`;
  ctx.translate(G.cx, G.cy); ctx.rotate(G.tilt); ctx.translate(-G.cx, -G.cy);
  let extra = 0;
  for (const o of lay.glyphs) {
    const r = mulberry32(h32(spec.seed, o.key));
    const rot = (tri(r) * 1.8 * Math.PI) / 180, dy = tri(r) * 0.02, sc = 1 + tri(r) * 0.03;
    // spacing wavers glyph by glyph; a word gap evens most of it out again, so the line (and the caret
    // of the input over it) never drifts far from where the font puts each letter
    extra = o.ch === " " ? extra * 0.4 + tri(r) * 0.06 + tri(r) * 0.015 : extra + tri(r) * 0.015;
    const press = r() * 0.012;
    if (o.ch === " ") continue;
    const xe = o.x + extra; // along the line, in em
    const wander = 0.03 * (0.6 * Math.sin((6.2832 * xe) / 5.6 + G.p1) + 0.4 * Math.sin((6.2832 * xe) / 13.5 + G.p2));
    ctx.save();
    ctx.translate(G.left + xe * em, G.cy + (dy + wander) * em);
    ctx.rotate(rot); ctx.scale(sc, sc);
    if (spec.bw && EMOJI.test(o.g)) {
      const t = ctx.getTransform(), k = Math.max(0.05, Math.hypot(t.a, t.b)), px = Math.max(4, Math.min(1024, Math.round(em * k)));
      const c = greyGlyph(o.g, px), u = em / px; // canvas pixels → the collage's units
      ctx.drawImage(c, -c.pad * u, -c.base * u, c.width * u, c.height * u);
    } else ctx.fillText(o.g, 0, 0);
    if (press > 0.001 && o.g.length === 1 && !EMOJI.test(o.g)) { ctx.lineWidth = press * em; ctx.strokeText(o.g, 0, 0); } // pen pressure (not on emoji)
    ctx.restore();
  }
  ctx.restore();
}

/* ---------- on the page ----------
   o: { stage, wrap, app, spec() → { text, seed, paper, frame, ratio, photos }, begin(), commit(text), haptic() } */
export function mountCaption(o) {
  const { stage, wrap, app } = o;
  const chin = document.createElement("div");
  chin.className = "chin";
  chin.hidden = true;
  chin.innerHTML = `<canvas class="ink" aria-hidden="true"></canvas>`;
  const canvas = chin.querySelector("canvas");
  const input = document.createElement("input");
  Object.assign(input, { type: "text", id: "captionIn", autocomplete: "off", spellcheck: false, enterKeyHint: "done" });
  input.className = "caption-in";
  input.setAttribute("autocorrect", "on");
  input.setAttribute("autocapitalize", "sentences");
  input.setAttribute("aria-label", "Caption");
  input.tabIndex = -1;
  // near the end of the room, how much is left (in the chin's corner, under the writing)
  const left = document.createElement("span");
  left.className = "cap-left";
  left.hidden = true;
  left.setAttribute("aria-live", "polite");
  stage.append(chin, input, left);

  let writing = false, draft = "", before = "", frame = 0, lifted = false, liftTimer = 0, settleTimer = 0;
  const spec = () => { const s = o.spec(); return writing ? { ...s, text: draft } : s; };
  const isOpen = () => { const s = o.spec(); return s.photos > 0 && (!!s.text || writing); };

  function paint() {
    const s = o.spec(), open = isOpen();
    chin.hidden = !open;
    input.hidden = !open;
    input.tabIndex = open ? 0 : -1;
    if (!open) return;
    const W = 1000, H = W / s.ratio, band = bandOf(W, H, s.frame, true);
    const sw = stage.clientWidth, sh = stage.clientHeight;
    if (!sw || !sh) return;
    const k = sw / W;
    chin.style.height = `${((band / H) * 100).toFixed(4)}%`;
    // the canvas, at the screen's resolution
    const dpr = Math.min(3, devicePixelRatio || 1);
    const cw = Math.round(sw * dpr), ch = Math.max(1, Math.round(band * k * dpr));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    const kp = cw / W;
    ctx.setTransform(kp, 0, 0, kp, 0, -(H - band) * kp);
    const sp = spec();
    if (!fontOK) handReady().then(paint, () => {});
    if (sp.text) drawCaption(ctx, W, H, sp);
    else if (writing) drawCaption(ctx, W, H, { ...sp, text: PLACEHOLDER, seed: sp.seed || 7 }, { alpha: 0.38 });
    chin.classList.toggle("blank", !sp.text && !writing);
    // the input lies exactly over the line: same size, baseline, centre and tilt
    const lay = layoutOf(sp.text || PLACEHOLDER, sp.seed || 7), G = lineGeom(W, H, sp, lay);
    const emPx = G.em * k, fs = Math.max(16, emPx), sc = emPx / fs; // under 16px iOS would zoom the page
    const bw = ((W - 2 * G.f) * k) / sc, bh = Math.round(fs * 1.3);
    const by = (bh - 1.26 * fs) / 2 + 0.96 * fs; // the baseline inside the box (ascender .96, descender .30)
    Object.assign(input.style, {
      fontSize: `${fs}px`, lineHeight: `${bh}px`, height: `${bh}px`, width: `${bw}px`,
      left: `${(G.cx * k - bw / 2).toFixed(2)}px`, top: `${(G.cy * k - by).toFixed(2)}px`,
      transformOrigin: `${(bw / 2).toFixed(2)}px ${by.toFixed(2)}px`,
      transform: `rotate(${G.tilt.toFixed(5)}rad) scale(${sc.toFixed(4)})`,
      caretColor: inkOf(s.paper),
    });
    // the count of what's left, under the collage's bottom-right corner
    const room = MAX_LEN - (writing ? draft.length : 0);
    left.hidden = !writing || room > 10;
    if (!left.hidden) {
      left.textContent = room > 0 ? `${room} left` : "Full";
      left.classList.toggle("full", room <= 0);
      if (!lifted) placeCount(baseRect()); // lifted, moveTo places it where the collage is going
    }
    if (writing) lift();
  }
  const repaint = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(paint); };

  /* ---------- writing ---------- */
  function start() {
    if (writing || !o.spec().photos) return;
    writing = true;
    before = o.spec().text;
    draft = before;
    if (input.value !== before) input.value = before;
    app.classList.add("writing");
    o.begin(); // the app closes the pane and lets go of a selected photo, then renders (which paints)
    handReady().then(repaint, () => {});
    predictLift();
  }
  function finish() {
    if (!writing) return;
    writing = false;
    app.classList.remove("writing");
    left.hidden = true;
    clearTimeout(liftTimer);
    guess = 0;
    unlift();
    const text = clean(draft);
    input.value = text;
    o.commit(text); // the app stores it and renders: an empty caption closes the chin
  }
  // the Style pane's Caption row and a tap on the chin: start, then focus inside the same tap, which
  // is the only way iOS raises the keyboard
  function write() {
    start();
    paint();
    input.focus({ preventScroll: true });
    const n = input.value.length;
    try { input.setSelectionRange(n, n); } catch {}
  }
  input.addEventListener("focus", start);
  input.addEventListener("blur", finish);
  // Past 48, what was just typed or pasted is cut back in whole characters (never half an emoji), the
  // text after the caret stays, and the count says so with a nudge.
  input.addEventListener("input", (e) => {
    if (!e.isComposing && input.value.length > MAX_LEN) {
      const v = input.value, at = input.selectionStart ?? v.length, tail = v.slice(at);
      let head = "";
      for (const g of graphemes(v.slice(0, at))) { if (head.length + g.length + tail.length > MAX_LEN) break; head += g; }
      input.value = head + tail;
      try { input.setSelectionRange(head.length, head.length); } catch {}
      o.haptic();
      left.classList.remove("bump"); void left.offsetWidth; left.classList.add("bump");
    }
    draft = input.value.replace(/[\r\n]+/g, " ");
    o.typed?.();
    repaint();
  });
  input.addEventListener("compositionend", () => input.dispatchEvent(new Event("input"))); // the cut waits for a composed word
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); input.blur(); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); input.value = before; draft = before; input.blur(); }
  });
  chin.addEventListener("mousedown", (e) => { if (writing) e.preventDefault(); }); // keep the caret
  chin.addEventListener("click", (e) => { e.stopPropagation(); if (!writing) { o.haptic(); write(); } });

  // A tap anywhere else only puts the keyboard away (iOS doesn't on its own), and does nothing more.
  let swallow = false;
  const outside = (e) => writing && e.target !== input && !(e.target instanceof Node && chin.contains(e.target));
  addEventListener("pointerdown", (e) => {
    if (!outside(e)) return;
    e.stopPropagation();
    swallow = true;
    input.blur();
  }, true);
  addEventListener("click", (e) => {
    if (!swallow) return;
    swallow = false;
    e.stopPropagation(); e.preventDefault();
  }, true);
  addEventListener("pointerup", () => setTimeout(() => { swallow = false; }, 400), true);

  // The page going away mid-edit (reload, or iOS unloading the tab) keeps the words.
  const keep = () => { if (writing) input.blur(); if (writing) finish(); };
  addEventListener("pagehide", keep);
  document.addEventListener("visibilitychange", () => { if (document.hidden) keep(); });

  /* ---------- the keyboard: the collage rises to sit just above it, whole ----------
     iOS shrinks only the visual viewport when the keyboard opens, so nothing re-fits on its own. The
     stage area is moved (and if it must, scaled down) so the collage's foot is 12px above the
     keyboard. Before the keyboard's first answer it goes to where the keyboard will most likely be
     (the last measured height), so Safari has nothing to scroll into view. */
  const vv = window.visualViewport;
  const COARSE = matchMedia("(pointer: coarse)").matches;
  const kbGuess = () => { const v = parseFloat(localStorage.getItem("collage.kb") || ""); return v > 120 ? v : Math.round(innerHeight * 0.42); };
  const covered = () => (vv ? Math.max(0, innerHeight - (vv.offsetTop + vv.height)) : 0);
  // the collage's box as laid out, before any lift (offsets ignore transforms)
  // the count goes under the collage, else beside it (short of the sidebar), else in the chin's corner;
  // sr is where the collage is, or is going (the lift is a transition)
  function placeCount(sr) {
    if (left.hidden) return;
    const bottom = vv ? vv.offsetTop + vv.height : innerHeight;
    const p = document.getElementById("panel")?.getBoundingClientRect(), edge = p && p.width && p.left >= sr.right - 1 ? p.left : innerWidth;
    const below = sr.bottom + 16 <= bottom, beside = sr.right + 80 <= edge;
    left.classList.toggle("side", !below && beside);
    left.classList.toggle("in", !below && !beside);
  }
  function baseRect() {
    const a = app.getBoundingClientRect();
    const top = a.top + wrap.offsetTop + stage.offsetTop;
    return { top, bottom: top + stage.offsetHeight, height: stage.offsetHeight, left: a.left + wrap.offsetLeft + stage.offsetLeft, width: stage.offsetWidth };
  }
  function moveTo(kbTop, viewTop) {
    const r = baseRect();
    const safe = parseFloat(getComputedStyle(app).paddingTop) || 0;
    const room = kbTop - 20 - (viewTop + safe + 8);
    const s = Math.min(1, room / r.height);
    const dy = Math.min(0, kbTop - 20 - r.bottom);
    if (dy === 0 && s >= 1) { unlift(); return; }
    wrap.style.transformOrigin = `${(r.left + r.width / 2 - app.getBoundingClientRect().left - wrap.offsetLeft).toFixed(1)}px ${(r.bottom - app.getBoundingClientRect().top - wrap.offsetTop).toFixed(1)}px`;
    wrap.style.transform = `translateY(${dy.toFixed(1)}px) scale(${Math.max(0.3, s).toFixed(4)})`;
    left.style.fontSize = left.style.lineHeight = `${(10 / Math.max(0.3, s)).toFixed(2)}px`;
    const k = Math.max(0.3, s), cx = r.left + r.width / 2;
    placeCount({ bottom: r.bottom + dy, right: cx + (r.width * k) / 2 });
    wrap.classList.add("lifted");
    lifted = true;
  }
  let guess = 0; // where the keyboard's top will most likely be, until it answers
  function lift() {
    if (!writing) return;
    const c = covered();
    if (c > 80) {
      guess = 0;
      clearTimeout(liftTimer);
      try { localStorage.setItem("collage.kb", String(Math.round(c))); } catch {}
      moveTo(vv.offsetTop + vv.height, vv.offsetTop);
    } else if (guess) moveTo(guess, 0);
    else unlift();
  }
  function predictLift() {
    if (!COARSE || !vv || covered() > 80) { lift(); return; }
    guess = innerHeight - kbGuess();
    lift();
    // no keyboard came (a hardware keyboard, or an emulator): come back down
    clearTimeout(liftTimer);
    liftTimer = setTimeout(() => { guess = 0; lift(); }, 1200);
  }
  function unlift() {
    if (!lifted) return;
    lifted = false;
    wrap.style.transform = "";
    left.style.fontSize = left.style.lineHeight = "";
    placeCount(baseRect());
    clearTimeout(settleTimer);
    // iOS has been seen to leave the visual viewport scrolled after the keyboard goes
    settleTimer = setTimeout(() => { if (!writing && vv && vv.offsetTop > 0) scrollTo(0, 0); }, 600);
  }
  if (vv) {
    vv.addEventListener("resize", () => { if (writing) lift(); });
    vv.addEventListener("scroll", () => { if (writing) lift(); });
  }

  return { paint, repaint, write, isOpen, writing: () => writing, draft: () => draft };
}

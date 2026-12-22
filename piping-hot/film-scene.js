"use strict";
/* The share film, drawn frame by frame. Each shot is the real game in an iframe with a clock we turn by hand (see film.js),
   copied onto one canvas with the prompt laid over it. Cuts sit on the bars of the game's own music. */
const INK = "#3b1226", PAPER = "#fffaf0", RED = "#e4002b", FPS = 60;
const PROMPT = "create a high pace platformer game in a web artifact that I can play on my phone";
const T0 = 2, BAR = 60 / 162 * 4, at = b => T0 + b * BAR;
/* level, run time at the first frame, start and end in the film */
const SHOTS = [
  { lvl: 0, from: -T0, a: 0, b: at(.5) },
  { lvl: 0, from: 6.12, a: at(.5), b: at(1.5), cap: "a high pace" },
  { lvl: 1, from: 6.75, a: at(1.5), b: at(2.5), cap: "platformer game" },
  { lvl: 2, from: 2.62, a: at(2.5), b: at(3.5), cap: "in a web artifact", frame: "browser" },
  { lvl: 4, from: 2.75, a: at(3.5), b: at(5), cap: "that I can play on my phone", frame: "phone" },
  { lvl: 5, from: 3.0, a: at(5), b: at(5.5), word: "from" },
  { lvl: 3, from: 5.85, a: at(5.5), b: at(6), word: "one" },
  { lvl: 6, from: 14.35, a: at(6), b: at(6.5), word: "single" },
  { lvl: 7, from: 15.3, a: at(6.5), b: at(7), word: "prompt" },
  { lvl: 0, from: 13.85, a: at(7), b: at(9.5), end: true },
];
const LENGTH = at(9.5);
let W, H, tall, c, RUNS;
const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3), back = x => { x = Math.min(1, Math.max(0, x)); return 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); };
const log = []; /* [film time, sound] */

async function setup(w, h, runs) {
  W = w; H = h; tall = h > w; RUNS = runs; const cv = document.getElementById("out"); cv.width = W; cv.height = H; c = cv.getContext("2d");
  await Promise.all(["400 80px Shrikhand", "600 40px Rubik", "700 40px Rubik"].map(f => document.fonts.load(f, "Piping")));
  await Promise.all(SHOTS.map(s => new Promise(ok => {
    const f = document.createElement("iframe"), v = s.frame === "phone" ? [390, 800, 2] : s.frame === "browser" ? (tall ? [980, 860, 1] : [900, 440, 1.2]) : tall ? [W / 2, H / 2, 2] : [W, H, 1];
    f.width = v[0]; f.height = v[1]; f.src = "/piping-hot/#dpr=" + v[2]; f.onload = () => { s.w = f.contentWindow; s.v = v; ok(); }; document.body.append(f);
  })));
  for (const s of SHOTS) start(s);
}
function start(s) {
  const g = s.w, d = g.document; g.film.sounds = []; g.film.off = true;
  g.film.run(RUNS[s.lvl]); g.film.tick();
  d.querySelector(`#orders button[data-i="${s.lvl}"]`).click(); d.getElementById("play").click(); g.film.tick();
  if (s.from >= 0) { go(s); for (let n = Math.round(s.from * FPS); n > 0; n--) g.film.tick(); }
  g.film.sounds.length = 0;
}
function go(s) { const cv = s.w.document.getElementById("cv"), o = { pointerId: 1, clientX: s.v[0] * .8, clientY: 300, pointerType: "touch", bubbles: true }; cv.dispatchEvent(new s.w.PointerEvent("pointerdown", o)); cv.dispatchEvent(new s.w.PointerEvent("pointerup", o)); s.gone = true; }

function type(text, x, y, size, { fill = "#fff", line = INK, w = size * .17, rot = -.05, k = 1, align = "left", font = "Shrikhand", weight = 400 } = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(k, k); c.font = `${weight} ${size}px ${font}, serif`; c.textAlign = align; c.textBaseline = "alphabetic"; c.lineJoin = "round";
  if (line) { c.strokeStyle = line; c.lineWidth = w; c.strokeText(text, 0, 0); } c.fillStyle = fill; c.fillText(text, 0, 0); c.restore();
}
const box = (x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); };
function wrap(text, width) { const o = [""]; for (const w of text.split(" ")) { const n = o.at(-1) ? o.at(-1) + " " + w : w; if (c.measureText(n).width > width) o.push(w); else o[o.length - 1] = n; } return o; }

/* the message box: whole from the first frame, because that frame is the thumbnail in some apps; a marker reads along, then it is sent */
function composer(x, y, w, fs, shown, press) {
  const pad = fs * .75; type("The only prompt was", x + 4, y, fs * 1.32, { rot: 0 });
  c.font = `600 ${fs}px Rubik, sans-serif`; const lines = wrap(PROMPT, w - pad * 2), lh = fs * 1.27, top = y + fs * .75, h = pad * 1.7 + lines.length * lh + fs * 1.45;
  box(x, top, w, h, fs * .75, INK); box(x + 5, top + 5, w - 10, h - 10, fs * .65, "#fff");
  c.textAlign = "left"; c.textBaseline = "alphabetic"; let left = shown;
  lines.forEach((l, i) => {
    const Y = top + pad + fs * .85 + i * lh, n = Math.min(l.length, Math.max(0, left)); left -= l.length + 1;
    if (n > 0) box(x + pad - fs * .12, Y - fs * .86, c.measureText(l.slice(0, n)).width + fs * .24, fs * 1.14, fs * .2, "#ffdf5e");
    c.fillStyle = INK; c.fillText(l, x + pad, Y);
  });
  const by = top + h - fs * 1.25; c.fillStyle = "#7a5563"; c.font = `600 ${fs * .62}px Rubik, sans-serif`; c.fillText("Opus 5.6 on Extra effort", x + pad, by + fs * .2);
  const r = fs * .82 * (1 - press * .16), bx = x + w - pad - fs * .45; c.fillStyle = RED; c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill();
  c.strokeStyle = "#fff"; c.lineWidth = fs * .15; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(bx, by + r * .45); c.lineTo(bx, by - r * .42); c.moveTo(bx - r * .4, by - r * .05); c.lineTo(bx, by - r * .45); c.lineTo(bx + r * .4, by - r * .05); c.stroke();
}
function full(s, t) { const k = 1 + .09 * (1 - ease((t - s.a) / .22)) * (s.a ? 1 : 0), cv = s.w.document.getElementById("cv"); c.drawImage(cv, W / 2 - W * k / 2, H / 2 - H * k / 2, W * k, H * k); }
function browser(s, t) {
  const cv = s.w.document.getElementById("cv"), k = .94 + .06 * back((t - s.a) / .25), w = tall ? 980 : 940, bar = tall ? 74 : 50, h = bar + w * s.v[1] / s.v[0], x = (W - w) / 2, y = tall ? 120 : 32;
  c.fillStyle = "#ffb52e"; c.fillRect(0, 0, W, H); c.fillStyle = "#ffd06a"; c.beginPath(); c.arc(W * .82, H * .2, H * .5, 0, 7); c.fill();
  c.save(); c.translate(W / 2, y + h / 2); c.scale(k, k); c.rotate((1 - ease((t - s.a) / .3)) * -.03 - .008); c.translate(-W / 2, -y - h / 2);
  box(x - 6, y - 6, w + 12, h + 12, 26, INK); c.beginPath(); c.roundRect(x, y, w, h, 20); c.clip(); c.fillStyle = PAPER; c.fillRect(x, y, w, bar);
  ["#e4002b", "#ffb52e", "#3f9b3a"].forEach((q, i) => { c.fillStyle = q; c.beginPath(); c.arc(x + bar * (.55 + i * .42), y + bar / 2, bar * .14, 0, 7); c.fill(); });
  box(x + w * .22, y + bar * .17, w * .56, bar * .66, bar * .33, "#f0e0cd"); c.fillStyle = INK; c.font = `600 ${bar * .38}px Rubik, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("kvendrik.com/piping-hot", x + w / 2, y + bar * .53);
  c.drawImage(cv, x, y + bar, w, h - bar); c.restore();
}
function phone(s, t) {
  const cv = s.w.document.getElementById("cv"), h = tall ? 1040 : 590, w = h * .4875, p = h * .022, x = tall ? (W - w) / 2 : W * .69 - w / 2, y = tall ? H - h - 20 : 20, rise = (1 - back((t - s.a) / .3)) * H * .5;
  c.fillStyle = RED; c.fillRect(0, 0, W, H); c.fillStyle = "#c40025"; c.beginPath(); c.arc(x + w / 2, y + h * .5, h * .62, 0, 7); c.fill();
  c.save(); c.translate(x + w / 2, y + h / 2 + rise); c.rotate(.05 + Math.sin((t - s.a) * 2) * .012); c.translate(-x - w / 2, -y - h / 2);
  box(x - p, y - p, w + p * 2, h + p * 2, h * .085, INK); c.beginPath(); c.roundRect(x, y, w, h, h * .068); c.clip(); c.drawImage(cv, x, y, w, h);
  const u = w / 390, S = s.w.film.S; if (S) {
    box(x + 14 * u, y + 34 * u, 214 * u, 40 * u, 20 * u, INK); box(x + 19 * u, y + 39 * u, 204 * u * (S.heat - 30) / 60, 30 * u, 15 * u, RED); type(Math.round(S.heat) + "°", x + 28 * u, y + 62 * u, 22 * u, { line: null, rot: 0 });
    box(x + 238 * u, y + 34 * u, 138 * u, 40 * u, 20 * u, INK); c.fillStyle = "#fff"; c.font = `700 ${18 * u}px Rubik`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(S.t.toFixed(1), x + 307 * u, y + 55 * u);
    [[62, S.s, 1], [328, S.j, -1]].forEach(([px, on, d]) => { const X = x + px * u, Y = y + 724 * u; c.beginPath(); c.arc(X, Y, 41 * u, 0, 7); c.fillStyle = on ? RED : "rgba(59,18,38,.4)"; c.fill(); c.lineWidth = 3 * u; c.strokeStyle = "#fff"; c.stroke(); c.lineWidth = 6 * u; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(X, Y - 13 * u); c.lineTo(X, Y + 13 * u); c.moveTo(X - 11 * u, Y + 2 * u * d); c.lineTo(X, Y + 13 * u * d); c.lineTo(X + 11 * u, Y + 2 * u * d); c.stroke(); });
  }
  c.restore();
}
function render(n) {
  const t = n / FPS, s = SHOTS.find(q => t < q.b - 1e-6) || SHOTS.at(-1), first = !s.seen; s.seen = true;
  if (s.from < 0 && t >= T0 && !s.gone) go(s);
  s.w.film.tick(); for (const q of s.w.film.sounds.splice(0)) log.push([t, q]);
  (s.frame === "browser" ? browser : s.frame === "phone" ? phone : full)(s, t);
  const q = t - s.a;
  if (s.from < 0) {
    const shown = Math.floor(Math.max(0, t - .2) / 1.4 * PROMPT.length), press = t > 1.78 && t < 1.95 ? 1 : 0, fly = Math.max(0, t - 1.95) / .34, e = fly * fly;
    if (shown <= PROMPT.length && shown !== render.typed) { render.typed = shown; if (PROMPT[shown] === " ") log.push([t, "type"]); } if (press && !render.sent) { render.sent = 1; log.push([t, "tick"], [t + .17, "dash"]); }
    if (fly < 1.2) { c.save(); c.translate(W / 2, H / 2 - e * H * 1.1); c.rotate(-e * .12); c.translate(-W / 2, -H / 2); tall ? composer(56, 128, 968, 56, shown, press) : composer(452, 96, 700, 42, shown, press); c.restore(); }
  }
  if (first && s.a) log.push([t, "shock"]);
  const slam = back(q / .16), k = 1.5 - .5 * slam;
  if (s.cap && s.frame === "phone") (tall ? ["that I can", "play on my phone"] : ["that I can", "play on", "my phone"]).forEach((l, i) => { const z = q - i * BAR / 8; if (z > 0) type(l, tall ? W / 2 : 56, tall ? 120 + i * 112 : 200 + i * 122, tall ? 104 : 108, { k: 1.4 - .4 * back(z / .16), align: tall ? "center" : "left" }); });
  else if (s.cap) type(s.cap, tall ? W / 2 : W / 2, tall ? H - 130 : H - 44, tall ? (s.cap.length > 14 ? 112 : 136) : 104, { k, align: "center", rot: -.035 });
  if (s.word) type(s.word, W / 2, tall ? 330 : 190, tall ? (s.word.length > 5 ? 205 : 250) : 190, { k: 1.35 - .35 * slam, align: "center", rot: -.05 });
  if (s.end) {
    const z = q - BAR * .5, y = q - BAR * .75;
    if (z > 0) { if (!render.logo) { render.logo = 1; log.push([t, "super"], [t, "smash"]); } type("Piping hot", W / 2, tall ? 330 : 172, tall ? 170 : 172, { k: 1.6 - .6 * back(z / .2), align: "center", rot: -.05 }); }
    if (y > 0) {
      const o = back(y / .22), Y = tall ? 1010 : 496, fs = tall ? 58 : 46; c.save(); c.translate(W / 2, Y + (1 - o) * 200); c.font = `700 ${fs}px Rubik, sans-serif`; const w = c.measureText("kvendrik.com/piping-hot").width + fs * 1.6;
      box(-w / 2, -fs * .95 + 8, w, fs * 1.9, fs * .55, "#97001d"); box(-w / 2, -fs * .95, w, fs * 1.9, fs * .55, RED); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("kvendrik.com/piping-hot", 0, 3);
      c.font = `600 ${fs * .6}px Rubik, sans-serif`; const L = "One prompt, Opus 5.6 on Extra effort", lw = c.measureText(L).width + fs; box(-lw / 2, fs * 1.18, lw, fs * 1.02, fs * .3, PAPER); c.fillStyle = INK; c.fillText(L, 0, fs * 1.71); c.restore();
    }
  }
  if (s.a && q < .05) { c.globalAlpha = .7 * (1 - q / .05); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  return document.getElementById("out").toDataURL("image/jpeg", .97);
}

/* the soundtrack: the game's own synthesiser, pointed at an offline recorder */
async function soundtrack() {
  const rate = 48000, off = new OfflineAudioContext(2, Math.ceil(LENGTH * rate), rate); let T = 0, beat = null;
  const fake = { state: "running", sampleRate: rate, destination: off.destination, get currentTime() { return T; }, resume: async () => { }, suspend: async () => { } };
  for (const m of ["createGain", "createDynamicsCompressor", "createBuffer", "createOscillator", "createBiquadFilter", "createBufferSource"]) fake[m] = (...a) => off[m](...a);
  window.AudioContext = function () { return fake; }; window.setInterval = f => { beat = f; return 1; }; window.clearInterval = () => { };
  Sound.wake(); const ev = log.slice().sort((a, b) => a[0] - b[0]); let i = 0, on = false; const last = {};
  for (let n = 0; n < LENGTH * FPS; n++) {
    T = n / FPS; if (!on && T >= T0 - .08 - 1e-6) { T = T0 - .08; Sound.pace(.5); Sound.music(true, 2); on = true; }
    if (T > at(5)) Sound.pace(1); if (T > at(7)) Sound.pace(.55); if (beat && T < LENGTH - .35) beat();
    for (; i < ev.length && ev[i][0] <= T + 1e-6; i++) { const [, q] = ev[i]; if (T - (last[q] ?? -1) < .035) continue; last[q] = T; Sound.fx(q === "type" ? "crack" : q); }
  }
  const b = await off.startRendering(), len = b.length, L = b.getChannelData(0), R = b.getChannelData(1), o = new Int16Array(len * 2); let peak = 0;
  for (let j = 0; j < len; j++) { const f = Math.min(1, (len - j) / (rate * .5)); L[j] *= f; R[j] *= f; peak = Math.max(peak, Math.abs(L[j]), Math.abs(R[j])); }
  for (let j = 0; j < len; j++) { o[j * 2] = L[j] / peak * 30000; o[j * 2 + 1] = R[j] / peak * 30000; }
  const u = new Uint8Array(o.buffer); let s = ""; for (let j = 0; j < u.length; j += 32768) s += String.fromCharCode(...u.subarray(j, j + 32768)); return btoa(s);
}

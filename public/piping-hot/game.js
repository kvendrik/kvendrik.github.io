"use strict";
{
  const $ = id => document.getElementById(id), cv = $("cv"), c = cv.getContext("2d", { alpha: false });
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const KEY = "piping-hot-v1", GHOST = "piping-hot-ghost-", OVER = LEVELS.length;
  let save = { l: [], over: 0, mute: false };
  try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
  Sound.on = !save.mute;
  const NIGHT = { name: "Overtime", who: "whoever is still up", kind: "critic", soup: "#ff5a36", pal: ["#ff7a4d", "#ffe3a8", "#ffb173", "#f58c5c", ["#1d6f8a", "#24507a", "#2a8f94"], "#fff6e0", "#e4002b"] };
  const info = i => i === OVER ? NIGHT : LEVELS[i];
  const open = i => i === 0 || !!save.l[i - 1] || !!save.l[i];
  const heatRank = h => h >= 70 ? 3 : h >= 50 ? 2 : 1;

  let mode = "menu", sel = 0, W = 0, H = 0, tile = 32, dpr = 1, VW = 12, VH = 20;
  let world, S, theme, acc = 0, last = 0, clock = 0, freeze = 0, shake = 0, demoN = 0, endT = 0, flight = 0;
  let cam = { x: 0, y: 0, la: 0 }, parts = [], bounces = new Map(), trail = [], anim, rec = [], old = null, steps = 0;
  const held = { l: new Set(), r: new Set() }; let tapsR = 0, tapsL = 0, tipNow = "";

  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    tile = Math.max(20, Math.min(62, W / 12.4, H / 10.2)); if (W > H) tile = Math.max(20, Math.min(62, H / 10.2, W / 17));
    VW = W / tile; VH = H / tile; Draw.prepare(tile * dpr);
  }
  addEventListener("resize", resize); resize();

  function load(i) {
    theme = info(i); world = i === OVER ? overtime(Sim, Date.now() & 0xffffff) : buildLevel(Sim, i);
    S = Sim.newState(world); S.ev = []; acc = 0; freeze = 0; shake = 0; flight = 0; endT = 0; steps = 0; demoN = 0; rec = []; parts = []; trail = []; bounces.clear(); tapsL = tapsR = 0; $("pop").classList.remove("on");
    anim = { run: 0, sx: 1, sy: 1, low: 0, slosh: 0, sv: 0, served: false, scarf: Array.from({ length: 8 }, (_, n) => ({ x: S.x - .3 - n * .2, y: S.y - .3 })) };
    cam.la = VW * .2; cam.x = S.x + cam.la + side(); cam.y = S.y - VH * (eye() - .5);
  }
  const wide = () => W > H || W >= 900;
  const eye = () => mode === "menu" ? (wide() ? .68 : .43) : wide() ? .62 : .56;
  const side = () => mode === "menu" && wide() ? VW * .1 : 0;

  /* ---- screens ---- */
  function show(m) {
    mode = m;
    $("menu").hidden = m !== "menu"; $("hud").hidden = m === "menu" || m === "end"; $("ready").hidden = m !== "ready"; $("pause").hidden = m !== "pause"; $("end").hidden = m !== "end";
    Sound.music(m === "play", sel); if (document.activeElement && m === "play") document.activeElement.blur();
    held.l.clear(); held.r.clear(); $("padl").classList.remove("on"); $("padr").classList.remove("on");
  }
  const steamMark = (on, col) => `<svg viewBox="0 0 20 30" aria-hidden="true"><path d="M10 28C2 21 17 17 10 10 6 6 9 3 11 1" fill="none" stroke="${on ? col : "#e6d5c1"}" stroke-width="5" stroke-linecap="round"/></svg>`;
  function icon(o, n, dark) {
    const m = [0, 1, 2].map(i => `<path d="M${14 + i * 9} 17c-4-4 4-6 0-11" fill="none" stroke="${i < n ? "#e4002b" : dark ? "#76485c" : "#dcc7b0"}" stroke-width="3.4" stroke-linecap="round"/>`).join("");
    return `<svg viewBox="0 0 46 44" aria-hidden="true">${m}<path d="M4 24h38c0 10-7 17-19 17S4 34 4 24z" fill="#2b6cb0"/><ellipse cx="23" cy="24" rx="19" ry="5.4" fill="#fffaf0"/><ellipse cx="23" cy="24.4" rx="15.6" ry="3.8" fill="${o.soup}"/></svg>`;
  }
  function menu() {
    $("orders").innerHTML = LEVELS.map((o, i) => `<button data-i="${i}" ${open(i) ? "" : "disabled"} aria-pressed="${i === sel}" aria-label="Order ${i + 1}, ${o.name}">${icon(o, save.l[i] ? heatRank(save.l[i].h) : 0, i === sel)}<span>${i + 1}</span></button>`).join("");
    const o = LEVELS[sel], b = save.l[sel];
    $("about").innerHTML = `<b>${o.name} for ${o.who}</b>${b ? `Best ${b.t.toFixed(2)} s, arrived at ${Math.round(b.h)}°, ${bits(b.s)} of 3 star anise` : "Not delivered yet"}`;
    $("play").textContent = b ? "Run it again" : `Deliver order ${sel + 1}`;
    $("over").textContent = save.over ? `Overtime · best ${save.over} m` : "Overtime, no finish line";
    $("snd").innerHTML = `<svg width="26" height="26" viewBox="0 0 26 26"><path d="M3 10h5l6-5v16l-6-5H3z" fill="#3b1226"/>${save.mute ? '<path d="M17 9l7 8M24 9l-7 8" stroke="#e4002b" stroke-width="3" stroke-linecap="round"/>' : '<path d="M17.500 9.500q3 3.500 0 7M20.500 6.500q5.500 6.500 0 13" fill="none" stroke="#3b1226" stroke-width="2.600" stroke-linecap="round"/>'}</svg>`;
    $("snd").setAttribute("aria-label", save.mute ? "Turn sound on" : "Turn sound off");
  }
  const bits = n => (n & 1) + (n >> 1 & 1) + (n >> 2 & 1);
  function toMenu(i = sel) { sel = i === OVER ? Math.max(0, LEVELS.findIndex((_, n) => !save.l[n])) : i; show("menu"); menu(); load(sel); }
  function begin(i, wait = true) {
    sel = i; mode = "ready"; load(i); old = null;
    if (i !== OVER) try { old = JSON.parse(localStorage.getItem(GHOST + i) || "null"); } catch { }
    $("rname").textContent = theme.name; $("rwho").textContent = i === OVER ? "Run until the soup goes cold" : "for " + theme.who; $("track").hidden = i === OVER;
    show(wait ? "ready" : "play"); hud();
  }
  function finish() {
    const h = S.heat, over = sel === OVER, won = S.done;
    let best = false;
    if (over) { const d = Math.floor(S.x); best = d > save.over; if (best) save.over = d; }
    else if (won) {
      const p = save.l[sel]; best = !p || S.t < p.t;
      save.l[sel] = { t: p ? Math.min(p.t, S.t) : S.t, h: p ? Math.max(p.h, h) : h, s: (p ? p.s : 0) | S.stars };
      if (best) try { localStorage.setItem(GHOST + sel, JSON.stringify(rec)); } catch { }
    }
    store();
    const n = won ? heatRank(h) : 0;
    $("deg").textContent = over ? Math.floor(S.x) + " m" : Math.round(h) + "°"; $("deg").style.fontSize = over ? "64px" : "";
    $("word").textContent = over ? (best ? "New record" : "Soup's cold") : ["Stone cold", "Lukewarm", "Nice and hot", "Piping hot"][n];
    $("steams").innerHTML = over ? "" : [0, 1, 2].map(i => steamMark(i < n, "#e4002b")).join("");
    $("k1").textContent = "Time"; $("v1").textContent = S.t.toFixed(2) + " s";
    $("k2").textContent = best && !over ? "New best" : "Best"; $("v2").textContent = over ? save.over + " m" : save.l[sel] ? save.l[sel].t.toFixed(2) + " s" : "none";
    $("k3").textContent = over ? "Chilies" : "Star anise"; $("v3").textContent = over ? S.chilies : bits(S.stars) + " of 3";
    const more = won && sel < LEVELS.length - 1;
    $("next").textContent = more ? "Next order" : over || !won ? "Run it again" : "Overtime"; $("next").dataset.do = more ? "next" : over || !won ? "again" : "over"; $("again").hidden = over || !won;
    show("end"); $("next").focus({ preventScroll: true });
  }

  /* ---- input: right side jumps and dashes, left side slides and dives ---- */
  function press(side, id) {
    if (mode === "ready") { show("play"); return; }
    if (mode !== "play") return;
    if (side === "r") { held.r.add(id); tapsR = Math.min(2, tapsR + 1); } else { held.l.add(id); tapsL = Math.min(2, tapsL + 1); }
    $(side === "r" ? "padr" : "padl").classList.add("on");
  }
  function release(id) { for (const s of ["l", "r"]) if (held[s].delete(id) && !held[s].size) $(s === "r" ? "padr" : "padl").classList.remove("on"); }
  cv.addEventListener("pointerdown", e => { e.preventDefault(); Sound.wake(); try { cv.setPointerCapture(e.pointerId); } catch { } press(e.clientX > W * .42 || e.pointerType === "mouse" && e.button === 0 ? "r" : "l", e.pointerId); });
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) cv.addEventListener(n, e => { release(e.pointerId); Sound.wake(); });
  for (const n of ["touchstart", "touchmove"]) cv.addEventListener(n, e => e.preventDefault(), { passive: false });
  document.addEventListener("contextmenu", e => e.preventDefault());
  document.addEventListener("click", () => Sound.wake());
  const KEYS = { Space: "r", ArrowUp: "r", KeyW: "r", KeyK: "r", KeyX: "r", ArrowDown: "l", KeyS: "l", ShiftLeft: "l", ShiftRight: "l", KeyJ: "l", KeyZ: "l" };
  addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (["play", "ready", "pause"].includes(mode)) {
      if (e.code === "Escape" || e.code === "KeyP") { e.preventDefault(); if (!e.repeat) mode === "pause" ? show("play") : pause(); return; }
      if (e.code === "KeyR" && !e.repeat) return begin(sel, false);
    }
    if (KEYS[e.code] && (mode === "play" || mode === "ready")) { e.preventDefault(); Sound.wake(); if (!e.repeat) press(KEYS[e.code], e.code); }
  });
  addEventListener("keyup", e => release(e.code));
  const pause = () => { if (mode === "play" || mode === "ready") show("pause"); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) { if (mode === "play") pause(); Sound.sleep(); } });
  addEventListener("blur", () => { held.l.clear(); held.r.clear(); });

  const tap = (id, fn) => $(id).addEventListener("click", () => { Sound.wake(); Sound.fx("tick"); fn(); });
  $("orders").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; sel = +b.dataset.i; menu(); load(sel); $("orders").children[sel].focus({ preventScroll: true }); });
  tap("play", () => begin(sel)); tap("over", () => begin(OVER));
  tap("snd", () => { save.mute = !save.mute; Sound.on = !save.mute; store(); menu(); });
  tap("pauseb", pause); tap("resume", () => show("play")); tap("restart", () => begin(sel, false)); tap("quit", () => toMenu());
  tap("again", () => begin(sel, false)); tap("back", () => toMenu(S.done && sel < LEVELS.length - 1 && open(sel + 1) ? sel + 1 : sel));
  tap("next", () => { const d = $("next").dataset.do; d === "next" ? begin(sel + 1) : d === "over" ? begin(OVER) : begin(sel, false); });

  /* ---- effects ---- */
  const puff = (x, y, o = {}) => { if (parts.length > 170) parts.shift(); parts.push({ x, y, vx: 0, vy: 0, g: 0, r: .14, grow: .5, life: .5, age: 0, col: "#fff", a: .8, ...o }); };
  const burst = (x, y, n, sp, o) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = sp * (.4 + Math.random() * .8); puff(x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, ...o }); } };
  function pop(t) { const p = $("pop"); p.textContent = t; p.classList.remove("on"); void p.offsetWidth; p.classList.add("on"); }
  function react(e) {
    const [n, x, y] = e, quiet = mode === "menu";
    if (!quiet) Sound.fx(n);
    const dust = (k, w = 3) => { for (let i = 0; i < k; i++) puff(x + (Math.random() - .5) * .6, y - .08, { vx: (Math.random() - .5) * w, vy: -Math.random() * 1.2, r: .12, life: .35, a: .75 }); };
    const spill = k => burst(S.x, S.y - 1.2, k, 5, { col: theme.soup, g: 22, r: .1, grow: -.1, life: .6, a: 1 });
    const buzz = ms => { if (!quiet && !calm) try { navigator.vibrate?.(ms); } catch { } };
    switch (n) {
      case "jump": anim.sx = .78; anim.sy = 1.24; dust(4); break;
      case "super": anim.sx = .68; anim.sy = 1.36; dust(12, 7); if (!quiet) pop("Super jump"); break;
      case "kick": anim.sx = .8; anim.sy = 1.2; for (let i = 0; i < 6; i++) puff(x - S.dir * .4, y - Math.random(), { vx: S.dir * Math.random() * 4, vy: -Math.random() * 2, life: .35 }); break;
      case "dash": for (let i = 0; i < 9; i++) puff(x - S.dir * Math.random() * .5, y - .3 - Math.random() * .7, { vx: -S.dir * (3 + Math.random() * 5), life: .3, r: .13 }); shake = Math.max(shake, .06); break;
      case "land": anim.sx = 1.22; anim.sy = .78; dust(4); break;
      case "shock": anim.sx = 1.4; anim.sy = .6; dust(14, 11); shake = .22; buzz(12); break;
      case "slide": dust(4, 2); break;
      case "spring": anim.sx = .7; anim.sy = 1.32; for (const r of world.rects) if (r.kind === "awning" && x > r.x - .5 && x < r.x + r.w + .5) bounces.set(r, clock); break;
      case "smash": burst(x, y, 6, 7, { col: Math.random() < .5 ? "#c98a45" : "#e6ae66", g: 26, r: .15, grow: -.12, life: .6, a: 1 }); shake = .2; freeze = .045; buzz(10); break;
      case "coo": burst(x, y, 8, 5, { col: "#8fa1c4", g: 5, r: .12, grow: -.05, life: .6, a: 1 }); freeze = .05; shake = .1; break;
      case "chili": burst(x, y, 4, 3.5, { col: "#ff5a36", r: .08, grow: -.1, life: .3, a: 1 }); break;
      case "lime": burst(x, y, 10, 6, { col: "#a6de3c", r: .1, grow: -.1, life: .4, a: 1 }); freeze = .04; break;
      case "star": burst(x, y, 16, 7, { col: "#ffcf4a", r: .12, grow: -.12, life: .6, a: 1 }); freeze = .07; if (!quiet) pop("Star anise"); break;
      case "boil": shake = .12; burst(S.x, S.y - 1.2, 18, 5, { r: .2, grow: 1, life: .6 }); if (!quiet) pop("Boiling"); break;
      case "hurt": spill(16); shake = .3; freeze = .07; buzz(40); anim.sx = 1.25; anim.sy = .8; break;
      case "fall": spill(6); shake = .2; buzz(30); break;
      case "back": anim.sx = .6; anim.sy = 1.4; burst(x, y - .6, 8, 3, {}); anim.scarf.forEach(p => { p.x = x; p.y = y - .3; }); break;
      case "done": anim.served = true; flight = .001; Sound.music(false); if (!quiet) pop("Delivered"); break;
      case "cold": Sound.music(false); break;
    }
  }

  function tick() {
    let j = false, l = false;
    if (mode === "menu") { const a = DEMOS[sel] ? DEMOS[sel][Math.floor(demoN / 8)] : "0"; demoN++; j = a === "1"; l = a === "2"; S.heat = 90; if (a === undefined && !S.done) endT = 9; }
    else {
      j = held.r.size > 0; l = held.l.size > 0;
      if (tapsR) { if (S.j) j = false; else { j = true; tapsR--; } }
      if (tapsL) { if (S.s) l = false; else { l = true; tapsL--; } }
      if (steps % 10 === 0 && rec.length < 9000 && sel !== OVER) rec.push(Math.round(S.x * 20), Math.round(S.y * 20));
    }
    steps++; Sim.step(S, world, j, l);
  }

  function hud() {
    const k = (S.heat - 30) / 60; $("fill").style.transform = `scaleX(${Math.max(0, k).toFixed(3)})`; $("fill").style.background = S.heat >= 70 ? "#e4002b" : S.heat >= 50 ? "#f0720c" : "#7f93a8";
    const h = Math.round(S.heat) + "°", t = sel === OVER ? Math.floor(S.x) + " m" : S.t.toFixed(1);
    if ($("heat").textContent !== h) $("heat").textContent = h; if ($("clock").textContent !== t) $("clock").textContent = t;
    const tip = world.hints.find(q => S.x > q.x - 5 && S.x < q.x + 10)?.text || ""; if (tip !== tipNow) { tipNow = tip; if (tip) $("tip").textContent = tip; $("tip").classList.toggle("on", !!tip); }
    if (world.goal) $("prog").style.transform = `scaleX(${Math.min(1, Math.max(0, S.x / world.goal.x)).toFixed(3)})`;
  }

  function animate(dt) {
    const a = anim; a.run += Math.max(Math.abs(S.vx), S.wall && S.ground ? 8 : 0) * dt * 2.1;
    const e = 1 - Math.exp(-13 * dt); a.sx += (1 - a.sx) * e; a.sy += (1 - a.sy) * e; a.low += ((S.sliding ? 1 : 0) - a.low) * (1 - Math.exp(-24 * dt));
    a.sv += (-a.slosh * 90 - a.sv * 7 + (S.vy * .5 + Math.sin(a.run * 2) * 4) * (mode === "ready" ? 0 : 1)) * dt; a.slosh = Math.max(-.35, Math.min(.35, a.slosh + a.sv * dt));
    const sc = a.scarf, nx = S.x - S.dir * .34, ny = S.y - (S.sliding ? .22 : .4); sc[0].x = nx; sc[0].y = ny;
    for (let i = 1; i < sc.length; i++) {
      const p = sc[i], q = sc[i - 1]; p.x -= (S.dir * 1.6 + S.vx * .12) * dt; p.y += (1.1 + Math.sin(clock * 13 - i * 1.1) * (1.5 + Math.abs(S.vx) * .22)) * dt;
      const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || .001, L = .2; if (d > L) { p.x = q.x + dx / d * L; p.y = q.y + dy / d * L; }
    }
    /* the hotter the pace, the thicker the steam */
    if (!a.served && S.out <= 0 && Math.random() < dt * (14 + S.pace * 46) * ((S.heat - 20) / 70)) puff(S.x + (Math.random() - .5) * .4, S.y - S.h - .1, { vy: -1.4, vx: S.vx * .12, r: .13 + S.pace * .08, grow: .55, life: .55 + S.pace * .3, a: .75 });
    if (S.sliding && S.ground && Math.random() < dt * 60) puff(S.x - S.dir * .3, S.y - .05, { vx: -S.dir * 2, vy: -1, life: .3, r: .1 });
    if (S.zip >= 0) puff(S.x, S.y, { vx: -S.dir * 4, vy: 2 - Math.random() * 4, col: "#ffcf4a", r: .07, grow: -.1, life: .25, a: 1 });
    if (S.wall && !S.ground && S.vy > 0 && Math.random() < dt * 40) puff(S.x + S.wall * .32, S.y - .3, { vy: -1, vx: -S.wall, life: .3, r: .09 });
    if (S.dash > 0 || (S.pace > .85 && !calm)) { trail.push({ x: S.x, y: S.y, d: S.dir, age: 0 }); if (trail.length > 7) trail.shift(); }
    for (const t of trail) t.age += dt; trail = trail.filter(t => t.age < .16);
    for (const p of parts) { p.age += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r = Math.max(.01, p.r + p.grow * dt); } parts = parts.filter(p => p.age < p.life);
    if (flight > 0 && flight < 1) { flight = Math.min(1, flight + dt * 2.1); if (flight === 1) burst(world.goal.x + 1.7, world.goal.y - 1.4, 10, 3, {}); }
    /* camera */
    const tgt = S.out > 0 ? S.cp : S, main = S.out > 0 ? S.cp.d : S.main;
    cam.la += ((S.done ? VW * .12 : main * VW * .2) - cam.la) * (1 - Math.exp(-3.2 * dt));
    cam.x += (tgt.x + cam.la + side() - cam.x) * (1 - Math.exp(-(S.out > 0 ? 7 : 13) * dt));
    const wantY = tgt.y - VH * (eye() - .5); cam.y += (wantY - cam.y) * (1 - Math.exp(-(S.vy > 12 ? 10 : 6.5) * dt));
  }

  const kindFx = { bounce: r => { const t = clock - (bounces.get(r) ?? -9); return t < .5 ? Math.sin(t * 26) * Math.exp(-t * 7) * 1.5 : 0; }, kind: "radish", served: 0 };
  function paint() {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); Draw.backdrop(c, W, H, tile, cam, theme.pal, clock);
    const q = calm ? 0 : shake, sx = (Math.random() - .5) * q, sy = (Math.random() - .5) * q, k = dpr * tile, ox = W / 2 / tile - cam.x + sx, oy = H / 2 / tile - cam.y + sy;
    c.setTransform(k, 0, 0, k, ox * k, oy * k);
    kindFx.kind = theme.kind; kindFx.served = flight;
    Draw.world(c, { x0: -ox, x1: VW - ox, y0: -oy, y1: VH - oy }, world, S, theme.pal, theme.soup, clock, kindFx);
    if (old && mode === "play") { const n = S.t / Sim.DT / 10, i = Math.floor(n) * 2, f = n % 1; if (i + 3 < old.length) { const gx = (old[i] * (1 - f) + old[i + 2] * f) / 20, gy = (old[i + 1] * (1 - f) + old[i + 3] * f) / 20; if (Math.abs(old[i + 2] - old[i]) < 60) Draw.ghost(c, gx, gy, old[i + 2] >= old[i] ? 1 : -1); } }
    for (const t of trail) { c.globalAlpha = .3 * (1 - t.age / .16); c.fillStyle = "#fffaf0"; Draw.ell(c, t.x, t.y - .6, .55, .42); } c.globalAlpha = 1;
    const dots = white => { for (const p of parts) if ((p.col === "#fff") === white) { c.globalAlpha = p.a * (1 - p.age / p.life); c.fillStyle = p.col; Draw.ell(c, p.x, p.y, p.r, p.r); } c.globalAlpha = 1; };
    dots(true);
    if (S.out <= 0) Draw.hero(c, S, anim, theme.soup, clock);
    if (flight > 0 && flight < 1) { const g = world.goal, u = flight; Draw.bowl(c, S.x + (g.x + 1.7 - S.x) * u, S.y - 1.2 + (g.y - 1.32 - S.y + 1.2) * u - Math.sin(u * Math.PI) * 1.8, .44, theme.soup, "#2b6cb0", Math.sin(u * 6.28) * .25); }
    dots(false);
    if (!calm && mode !== "ready" && (S.dash > 0 || S.pace > .6)) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = "#fff"; c.globalAlpha = S.dash > 0 ? .5 : (S.pace - .6) * .9;
      for (let i = 0; i < 9; i++) { const y = Draw.hash(i + Math.floor(clock * 9) * 17) * H * .86, len = W * (.12 + .3 * Draw.hash(i * 5)), u = (clock * 2.6 + Draw.hash(i)) % 1, x = S.dir > 0 ? W * 1.1 - u * (W * 1.2 + len) : u * (W * 1.2 + len) - len; c.fillRect(x, y, len, 2 + i % 2); }
      c.globalAlpha = 1;
    }
  }

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (mode !== "pause") {
      clock += dt; shake *= Math.exp(-9 * dt); if (shake < .01) shake = 0;
      const live = (mode === "play" || mode === "end" || mode === "menu" && !calm) && !S.done && !S.cold;
      if (freeze > 0) freeze -= dt; else if (live && mode !== "end") {
        acc += dt; let n = 0; while (acc >= Sim.DT && n++ < 8) { acc -= Sim.DT; tick(); if (S.ev.length) { const q = S.ev; S.ev = []; q.forEach(react); } if (freeze > 0) break; } if (acc > .1) acc = 0;
      }
      if (S.done || S.cold) { S.vx = 0; S.vy = 0; }
      if ((S.done || S.cold || endT > 5) && mode !== "end") { endT += dt; if (mode === "play" && endT > (S.done ? 1.25 : .7)) finish(); else if (mode === "menu" && endT > 2.2) load(sel); }
      animate(dt); if (mode === "play") { hud(); Sound.pace(S.pace); }
      paint();
    }
    requestAnimationFrame(frame);
  }

  if (matchMedia("(hover:hover) and (pointer:fine)").matches) { $("zl").firstElementChild.innerHTML = "Down arrow: slide<br>in the air: dive"; $("zr").firstElementChild.innerHTML = "Space or click to run<br>then to jump, again to dash"; }
  const boot = d => {
    const first = LEVELS.findIndex((_, n) => !save.l[n]); toMenu(d && Number.isInteger(d.sel) && LEVELS[d.sel] && open(d.sel) ? d.sel : first < 0 ? 0 : first); requestAnimationFrame(frame);
  };
  window.claude?.hot?.snapshot?.(() => ({ sel: sel === OVER ? 0 : sel }));
  if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {});
}

"use strict";
/* Eight orders, laid out with the builder in sim.js. dx is measured from the left edge of the
   latest roof, up from its top. Colours: sky top, sky bottom, far town, near town, walls, trim, accent. */
const LEVELS = [
  { name: "Tomato soup", who: "Radish", kind: "radish", soup: "#ef3d1f", pal: ["#58cfd0", "#fff1b8", "#a9e2cf", "#79cbbf", ["#ff6b4a", "#f9a03f", "#e9486a"], "#fff6e0", "#0f7f86"],
    make({ r, g, c, arc, st, sp, pg, cr, wl, bb, hint, goal }) {
      r(18); hint(6, 4.4, "Tap to jump"); arc(15.2, 5, 5.6); g(3);
      r(9); arc(6.4, 5, 5.6); g(3);
      r(10, 1); c(3, .6, 4); arc(7.4, 5, 5.6); g(3);
      r(14); hint(1, 4.6, "Hold to jump higher"); wl(7, 0, 4, 2); c(7.5, 2.6, 3); st(9, 5); g(3);
      r(10, -1); hint(1, 4.6, "Tap again in the air to dash"); arc(8, 7, 9, 2.4); g(7);
      r(15); hint(2, 6, "Dash smashes crates"); cr(9, 0, 2, 4); c(11.5, .6, 3); g(3);
      r(11, -1); sp(5); arc(2.6, 5, 5.4, 2.3); g(4);
      r(19); hint(1, 4.6, "Left side: slide"); bb(9, 5); c(9, .4, 5); st(15, 3.4); g(3);
      r(13, 1); hint(1, 4.6, "Land on pigeons"); pg(7, .2); c(8, 4, 3); g(4);
      r(10, -1); sp(5); arc(2.6, 5, 5.4, 2.3); g(3);
      r(9, 1); cr(5, 0, 1, 3); c(6.5, .6, 2); g(6); st(12, 3.2);
      r(22); c(3, .6, 5); goal(16);
    } },
  { name: "Leek soup", who: "Mushroom", kind: "mushroom", soup: "#7fb03a", pal: ["#ffb52e", "#ffe9a3", "#ffd06a", "#f7ab3c", ["#0f8a8c", "#16697a", "#2aa198"], "#fff3cf", "#e8432e"],
    make({ r, g, c, arc, st, sp, pg, cr, wl, bb, shaft, hint, goal }) {
      r(14); arc(11.2, 5, 5.6); g(3);
      r(10, 1); pg(6, .2); g(4);
      r(13, -1); hint(1, 5, "At a wall, tap to kick off"); shaft(5);
      r(10, 5); c(2, .6, 4); arc(7.6, 6, 8, 2); g(5);
      r(10, -3); sp(5); arc(2.6, 5, 5.4, 2.3); g(3);
      r(14, -1); shaft(8); st(11, 9.6);
      r(9, 8); arc(6.6, 5, 6, 1.6); g(4);
      r(16, -4); bb(6, 4); c(6, .4, 4); g(3);
      r(10, 1); cr(6, 0, 1, 3); arc(8, 6, 9, 2); g(6);
      r(12, 1); wl(6, 0, 2, 2); pg(9, .2); st(6.5, 6.2); g(3);
      r(12, -1); shaft(6);
      r(10, 6); g(3); r(8, -2); c(2, .6, 4); g(3); r(8, -2); g(3);
      r(15); hint(1, 5, "Left side in the air: dive"); wl(8, 0, 1, 2); cr(9, 1, 3, 1); wl(12, 0, 1, 2); st(10, .5); g(4);
      r(11, 1); sp(5, 2); arc(2.8, 6, 6.6, 2.4); g(6);
      r(22, -1); c(3, .6, 6); goal(16);
    } },
  { name: "Beetroot soup", who: "Egg", kind: "egg", soup: "#c2185b", pal: ["#ff8a7a", "#ffd9b0", "#ffb59b", "#f28f86", ["#6d2e5f", "#8c3a68", "#54305f"], "#ffe7d1", "#19a7a0"],
    make({ r, g, c, arc, st, sp, pg, cr, wl, bb, pl, aw, zip, shaft, hint, goal }) {
      r(14); hint(5, 4.6, "Awnings bounce"); aw(10, 1, 3); c(12, 3.2, 4, .8, .8); g(0);
      r(10, 5); c(3, .6, 4); g(3);
      r(10, 1); hint(1, 4.6, "Catch the washing line"); zip(9, 2.2, 24, .6); c(12, 2.8, 5, 2, -.2); g(15);
      r(11, -1); pg(6, .2); g(4);
      r(8, -1); g(1); aw(9, .5, 3); g(3); st(12.5, 6.4); g(3); aw(15, .5, 3); g(4);
      r(12, 1); sp(6); arc(3.6, 5, 5.4, 2.3); g(3);
      r(13); aw(8, 1, 2); wl(12, 0, 1, 5); c(9, 4, 2);
      r(9, 5); zip(8, 2, 26, -3); c(11, 2.4, 6, 2.2, -.6); g(17);
      r(12, -4); cr(6, 0, 2, 4); c(8.5, .6, 3); st(14.5, 4.4); g(6);
      r(14); bb(6, 4); c(6, .4, 4); g(3);
      r(11, 1); shaft(7);
      r(8, 7); zip(7.4, 2, 20, -1); st(14, 3.6); g(12);
      r(9, -3); g(2); aw(9.5, 0, 2); g(5);
      r(22, 2); c(3, .6, 6); goal(16);
    } },
  { name: "Pumpkin soup", who: "Garlic", kind: "garlic", soup: "#f58a07", pal: ["#8fd3f4", "#f4fbff", "#c4e6f3", "#94cbe0", ["#d7263d", "#b3173a", "#f0563a"], "#ffffff", "#1f4e79"],
    make({ r, g, c, arc, st, sp, pg, cr, wl, bb, pl, aw, cb, zip, shaft, hint, goal }) {
      r(14); hint(5, 4.6, "Crackers crumble"); g(2); cb(16, 0, 4); g(6); cb(23, 1, 3); c(23, 1.6, 3); g(5); cb(28, 0, 4); g(9);
      r(10); sp(6); arc(3.6, 5, 5.4, 2.3); g(4);
      r(9, 1); cr(5, 0, 1, 4); arc(7, 6, 9, 2); g(6);
      r(8, -1); g(2); cb(10, 1, 3); g(3); cb(14, 2, 3); st(17.4, 6.2); g(4); cb(19, 2, 3); g(6);
      r(12, 1); pg(5, .2, 2, 4); g(3);
      r(12); aw(8, 1, 2);
      r(9, 4); g(2); cb(11, 0, 3); pg(12, 2.4); g(5); cb(16, 0, 3); g(5);
      r(16); bb(5, 3); sp(10); arc(8, 5, 5.4, 2.3); g(3);
      r(12, -2); shaft(9); st(11, 10.6);
      r(8, 9); zip(7.4, 2, 24, -4); c(10, 2.2, 6, 2, -.7); g(16);
      r(10, -5); cr(5, 0, 2, 4); g(7); c(11, 2.4, 4);
      r(10); st(9.5, 4); cb(12, 1, 3); g(6); cb(18, 1, 2); pg(18, 1.6); g(7);
      r(22); c(3, .6, 6); goal(16);
    } },
  { name: "Pea soup", who: "Carrot", kind: "carrot", soup: "#5fae2e", pal: ["#ffd1dc", "#fff6ee", "#f9bccb", "#ee97b0", ["#3a86a8", "#2f6690", "#46a0a8"], "#fff7ee", "#e63946"],
    make({ r, g, c, arc, st, sp, pg, cr, wl, bb, pl, aw, cb, zip, tn, cp, shaft, hint, goal }) {
      r(12); arc(9.4, 5, 5.6); g(3);
      /* a tower of five floors, run back and forth */
      r(18); wl(0, 2, 1, 22); wl(17, 0, 1, 18);
      hint(4, 3.8, "Up through the tower"); c(4, .6, 6); aw(14, 1, 3); tn(15, 5, -1, 2); 
      wl(1, 5, 12, 1); cp(11, 6, -1); sp(7, 1, 6); c(5, 6.6, 1); c(9, 6.6, 1); aw(1, 7, 3); tn(1, 11, 1, 2);
      wl(5, 11, 12, 1); cp(6, 12); cr(10, 12, 1, 5); c(7, 12.6, 2); aw(14, 13, 3); tn(15, 17, -1, 2); st(16, 18.6);
      wl(1, 17, 12, 1); cp(11, 18, -1); pg(7, 18.2); aw(1, 19, 3); tn(1, 23, 1, 2);
      c(5, 24.4, 6, 2, -.2); g(3);
      r(12, 14); sp(6); arc(3.6, 5, 5.4, 2.3); g(5);
      r(9, -5); c(2, .6, 5); g(4);
      r(9, -4); cr(5, 0, 1, 3); st(11, 3.8); g(6);
      r(12); shaft(7); st(9, 9.8);
      r(9, 7); g(2); aw(11, -3, 3); g(5); aw(17, -3, 3); c(14, 1.6, 3); g(6);
      r(14); bb(6, 4); c(6, .4, 4); g(4);
      r(22, -1); c(3, .6, 6); goal(16);
    } },
  { name: "Noodle broth", who: "Onion", kind: "onion", soup: "#e0a526", pal: ["#19b5a5", "#c9f2d8", "#6fd3bf", "#38b39f", ["#f4a300", "#e4572e", "#f26d3d"], "#fffbe6", "#5b1e4d"],
    make({ r, g, c, arc, st, sp, pg, cr, wl, bb, pl, aw, cb, zip, sm, lm, shaft, hint, goal }) {
      r(13); hint(4, 4.8, "Ride the chimney steam"); sm(14, 3, -5, 6); c(14.5, 1, 4, 0, 1.3); g(5);
      r(9, 5); sp(5); arc(2.6, 5, 5.4, 2.3); g(3);
      r(9, -2); hint(0, 5, "A lime gives your dash back"); lm(13, 2.4); lm(18, 2.4); g(14);
      r(10); pg(5, .2); g(4);
      r(8, 1); sm(10, 2, -5, 4); sm(16, 2, -5, 6); c(13, 4, 2); st(16.5, 8.6); g(13);
      r(11, 3); cr(6, 0, 2, 4); g(3);
      r(10, -2); pg(11, 1); pg(15, 1.4); pg(19, 1.8); c(13, 3.6); c(17, 4); g(14);
      r(14); bb(5, 5); c(5, .4, 5); st(15, 3.6); g(3);
      r(12); shaft(6);
      r(8, 6); zip(7.4, 2, 18, 0); g(12); sm(21, 3, -6, 5); g(6);
      r(10, 2); sp(5, 2); arc(2.8, 5, 6, 2.4); g(6);
      r(9, -3); lm(12, 2.4); lm(16, 3); st(18.6, 5.2); g(11);
      r(22); c(3, .6, 6); goal(16);
    } },
  { name: "Aubergine stew", who: "Potato", kind: "potato", soup: "#8e3b9a", pal: ["#3d2c6b", "#f26b7d", "#8a4a86", "#5f3a78", ["#1fa39a", "#178a8f", "#2bb7a0"], "#fde7c8", "#ffd23f"],
    make({ r, g, c, arc, st, sp, pg, cr, wl, bb, pl, aw, cb, zip, sm, lm, tn, shaft, hint, goal }) {
      r(13); cr(8, 0, 1, 4); arc(10.4, 6, 9, 2); g(6);
      r(8); g(2); cb(10, 0, 3); g(4); cb(15, 1, 3); g(6);
      r(11, 1); bb(4, 3); g(4);
      r(12, -1); shaft(9);
      r(8, 9); g(3); r(8, -3); pg(4, .2); g(3); r(8, -3); g(5); st(10, 3.6);
      r(12); aw(9, 1, 3);
      r(8, 5); zip(7.4, 2, 20, -1); g(8); g(6);
      r(8, -2); lm(11, 2.4); lm(16, 2.4); g(13);
      r(14); sp(4); bb(8, 4); arc(1.6, 5, 5.4, 2.3); g(3);
      r(10, 1); cr(5, 0, 3, 4); st(6, .6); g(7);
      r(8); sm(10, 3, -5, 7); g(5);
      r(12, 6); sp(5, 2); arc(2.8, 5, 6, 2.4); g(4);
      r(8, -4); cb(9, 0, 3); g(5); aw(14, -1, 2); st(17, 5.4); g(5);
      r(12, 2); shaft(7);
      r(22, 7); c(3, .6, 6); goal(16);
    } },
  { name: "Secret broth", who: "the Critic", kind: "critic", soup: "#ffcf33", pal: ["#d93a2b", "#ffc06a", "#f0744a", "#c9402f", ["#234e70", "#1b3a57", "#2f6b8a"], "#fff0d6", "#ffd84d"],
    make({ r, g, c, arc, st, sp, pg, cr, wl, bb, pl, aw, cb, zip, sm, lm, tn, cp, shaft, hint, goal }) {
      r(12); bb(7, 3); arc(10, 5, 7, 2.2); g(4);
      r(9, 1); cr(5, 0, 1, 4); g(7); c(10, 2.4, 3, 2);
      r(12, -1); shaft(8);
      r(8, 8); zip(7.4, 2, 22, -3); g(14); c(10, 2.2, 5, 2.2, -.6);
      r(10, -4); sp(5, 2); arc(2.8, 5, 6, 2.4); g(5);
      r(8); g(1); cb(9, 0, 3); g(4); aw(14, 0, 2); g(5); sm(18, 3, -4, 7); g(6);
      r(9, 4); c(3, .6, 4); g(3);
      r(18); wl(0, 3, 1, 30); wl(17, 0, 1, 12); c(4, .6, 6); aw(14, 1, 3); tn(15, 5, -1, 2);
      wl(1, 5, 12, 1); cp(11, 6, -1); cr(7, 6, 1, 5); st(5, 6.6); aw(1, 7, 3); tn(1, 11, 1, 2);
      wl(5, 11, 13, 1); cp(6, 12); sp(11, 1, 12); c(8, 12.6, 1); g(5); 
      r(10, 9); pg(5, .2); g(4);
      r(8, -3); lm(12, 2.4); lm(17, 2.4); st(20, 4.2); g(14);
      r(9, -2); cr(4, 0, 2, 4); g(3);
      r(14, -1); sp(4); bb(8, 4); g(4);
      r(8, 1); pg(10, .6); pg(14, 1); g(9);
      r(12); shaft(10); st(11, 11.4);
      r(8, 10); g(4); r(8, -4); g(4); r(8, -4); g(6);
      r(24); c(3, .6, 8); goal(18);
    } },
];

/* Overtime: short pieces dealt in a random order, for as long as the soup stays warm. */
const PIECES = [
  [0, k => { k.r(9, k.lift(1)); k.arc(6.6, 5, 5.6); k.g(3); }],
  [0, k => { k.r(10, k.lift(-1)); k.sp(5); k.arc(2.6, 5, 5.4, 2.3); k.g(3); }],
  [0, k => { k.r(12, k.lift(1)); k.pg(6, .2); k.c(8, 4, 3); k.g(4); }],
  [0, k => { k.r(14, k.lift(0)); k.bb(6, 4); k.c(6, .4, 4); k.g(3); }],
  [0, k => { k.r(11, k.lift(-1)); k.cr(6, 0, 1, 3); k.c(7.5, .6, 3); k.g(4); }],
  [1, k => { k.r(9, k.lift(0)); k.arc(7, 7, 9, 2.4); k.g(7); }],
  [1, k => { k.r(13, k.lift(-1)); k.shaft(6); k.r(9, 6); k.arc(7, 5, 6, 1.6); k.g(4); k.r(9, -4); k.c(2, .6, 4); k.g(3); }],
  [1, k => { k.r(13, k.lift(0)); k.aw(9, 1, 3); k.c(11, 3.2, 4, .8, .8); k.r(9, 5); k.g(3); k.r(8, -4); k.g(3); }],
  [1, k => { k.r(9, k.lift(0)); k.zip(8, 2.2, 23, .6); k.c(11, 2.8, 5, 2, -.2); k.g(15); }],
  [2, k => { k.r(9, k.lift(0)); k.g(2); k.cb(11, 0, 4); k.g(6); k.cb(17, 1, 3); k.c(17, 1.6, 3); k.g(6); }],
  [2, k => { k.r(9, k.lift(-1)); k.sm(11, 3, -5, 5); k.c(11.5, 1, 4, 0, 1.1); k.g(6); k.r(9, 4); k.g(3); k.r(8, -4); k.g(3); }],
  [2, k => { k.r(9, k.lift(0)); k.cr(5, 0, 1, 4); k.arc(7, 6, 9, 2); k.g(7); }],
  [2, k => { k.r(9, k.lift(0)); k.lm(12, 2.4); k.lm(17, 2.4); k.g(14); }],
  [3, k => { k.r(14, k.lift(-1)); k.sp(4); k.bb(8, 4); k.arc(1.6, 5, 5.4, 2.3); k.g(4); }],
  [3, k => { k.r(9, k.lift(0)); k.pg(11, 1); k.pg(15, 1.4); k.c(13, 3.6); k.g(11); }],
  [3, k => { k.r(13, k.lift(0)); k.shaft(8); k.r(8, 8); k.zip(7.4, 2, 22, -4); k.c(10, 2.2, 5, 2.2, -.6); k.g(14); k.r(9, -7); k.g(4); }],
];
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function overtime(Sim, seed) {
  const w = Sim.newWorld(1), k = Sim.builder(w), rand = rng(seed); let last = -1, n = 0;
  k.lift = d => k.H > 6 ? -1 : k.H < -6 ? 1 : d;
  k.r(16); k.g(3); w.endless = true;
  w.more = x => {
    while (w.X < x + 60) {
      const top = Math.min(3, Math.floor(n / 5)); let i;
      do i = Math.floor(rand() * PIECES.length); while (i === last || PIECES[i][0] > top || (n > 20 && PIECES[i][0] < 1 && rand() < .6));
      PIECES[i][1](k); last = i; n++;
    }
  };
  w.more(0); return w;
}
/* degrees lost per second, set from the solver's best time for each order */
const DRAIN = [1.75, 1.7, 1.85, 1.75, 2.1, 1.9, 1.45, 1.3];
function buildLevel(Sim, i) { const w = Sim.newWorld(DRAIN[i]); LEVELS[i].make(Sim.builder(w)); return w; }
if (typeof module !== "undefined") module.exports = { LEVELS, PIECES, buildLevel, overtime };

"use strict";
/* All pictures. World drawing happens in tile units; the caller has already scaled the context. */
const Draw = (() => {
  const TAU = Math.PI * 2, INK = "#3b1226";
  const hash = n => { let t = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); t ^= t >>> 15; t = Math.imul(t, 0x85ebca6b); return ((t ^ t >>> 13) >>> 0) / 4294967296; };
  const ell = (c, x, y, rx, ry, r = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, TAU); c.fill(); };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
  const line = (c, w, col, pts) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); };

  /* ---- small sprites, drawn once per tile size with a pale outline so they read on any wall ---- */
  let S = {}, px = 0;
  function sprite(w, h, paint, halo = .09) {
    const cv = document.createElement("canvas"), c = cv.getContext("2d"), m = .16;
    cv.width = Math.ceil((w + m * 2) * px); cv.height = Math.ceil((h + m * 2) * px);
    if (halo) {
      const a = document.createElement("canvas"); a.width = cv.width; a.height = cv.height;
      const b = a.getContext("2d"); b.scale(px, px); b.translate(w / 2 + m, h / 2 + m); b.lineCap = b.lineJoin = "round"; paint(b);
      b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = "source-in"; b.fillStyle = "#fffaf0"; b.fillRect(0, 0, a.width, a.height);
      for (let i = 0; i < 12; i++) c.drawImage(a, Math.cos(i / 12 * TAU) * halo * px, Math.sin(i / 12 * TAU) * halo * px);
    }
    c.scale(px, px); c.translate(w / 2 + m, h / 2 + m); c.lineCap = c.lineJoin = "round"; paint(c);
    return { cv, w: w + m * 2, h: h + m * 2 };
  }
  const put = (c, s, x, y, k = 1, rot = 0, kx = 1) => {
    if (!rot && kx === 1) return c.drawImage(s.cv, x - s.w * k / 2, y - s.h * k / 2, s.w * k, s.h * k);
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(kx, 1); c.drawImage(s.cv, -s.w * k / 2, -s.h * k / 2, s.w * k, s.h * k); c.restore();
  };
  function prepare(tilePx) {
    tilePx = Math.round(tilePx); if (tilePx === px) return; px = tilePx;
    S.chili = sprite(.62, .66, c => {
      c.fillStyle = "#e3221c"; c.beginPath(); c.moveTo(.17, -.2); c.bezierCurveTo(.34, .02, .1, .33, -.29, .3); c.bezierCurveTo(-.05, .2, -.09, .02, -.05, -.16); c.closePath(); c.fill();
      c.strokeStyle = "#ff8c6b"; c.lineWidth = .05; c.beginPath(); c.moveTo(.12, -.08); c.quadraticCurveTo(.13, .1, -.02, .2); c.stroke();
      c.strokeStyle = "#2f7d32"; c.lineWidth = .09; c.beginPath(); c.moveTo(-.06, -.18); c.lineTo(.17, -.2); c.moveTo(.06, -.2); c.quadraticCurveTo(.08, -.3, .2, -.32); c.stroke();
    });
    S.lime = sprite(.95, .95, c => {
      c.fillStyle = "#3f9b1f"; ell(c, 0, 0, .46, .46); c.fillStyle = "#f3ffd0"; ell(c, 0, 0, .39, .39);
      c.fillStyle = "#a6de3c"; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * .06, Math.sin(a) * .06); c.arc(0, 0, .34, a + .1 - .39, a - .1 + .39); c.closePath(); c.fill(); }
    });
    S.star = sprite(1.1, 1.1, c => {
      for (let i = 0; i < 8; i++) { c.save(); c.rotate(i / 8 * TAU); c.fillStyle = "#8a4b16"; c.beginPath(); c.moveTo(0, -.06); c.quadraticCurveTo(.2, -.24, 0, -.54); c.quadraticCurveTo(-.2, -.24, 0, -.06); c.fill(); c.fillStyle = "#ffcf4a"; ell(c, 0, -.29, .055, .1); c.restore(); }
      c.fillStyle = "#c9772b"; ell(c, 0, 0, .11, .11);
    }, .1);
    S.fork = sprite(.62, .95, c => {
      c.strokeStyle = "#5c6b78"; c.lineWidth = .11; c.beginPath(); for (const x of [-.21, 0, .21]) { c.moveTo(x, -.4); c.lineTo(x, 0); } c.moveTo(-.21, -.02); c.quadraticCurveTo(-.2, .18, 0, .18); c.quadraticCurveTo(.2, .18, .21, -.02); c.moveTo(0, .15); c.lineTo(0, .46); c.stroke();
      c.strokeStyle = "#e6eef4"; c.lineWidth = .045; c.beginPath(); for (const x of [-.23, -.02, .19]) { c.moveTo(x, -.38); c.lineTo(x, -.02); } c.moveTo(-.02, .2); c.lineTo(-.02, .44); c.stroke();
    }, .07);
    S.crate = sprite(1, 1, c => {
      c.fillStyle = "#c98a45"; rr(c, -.49, -.49, .98, .98, .08); c.fill();
      c.fillStyle = "#e6ae66"; c.fillRect(-.36, -.36, .72, .72); line(c, .12, "#c98a45", [[-.34, .34], [.34, -.34]]);
      line(c, .05, "#8d5723", [[-.36, -.36], [.36, -.36], [.36, .36], [-.36, .36], [-.36, -.36]]);
      c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(-.49, -.47, .98, .06);
    }, 0);
    S.pigeon = [0, 1].map(up => sprite(1.25, 1.1, c => {
      c.fillStyle = "#6d7fa3"; c.beginPath(); c.moveTo(.5, .1); c.lineTo(.62, .24); c.lineTo(.2, .28); c.fill();
      ell(c, .04, .1, .36, .27); c.fillStyle = "#8fa1c4"; ell(c, -.05, .16, .24, .17);
      c.fillStyle = "#4d5c80"; ell(c, -.29, -.14, .19, .19); c.fillStyle = "#35b39a"; ell(c, -.22, .01, .13, .07, -.6);
      c.fillStyle = "#ff9a2e"; c.beginPath(); c.moveTo(-.46, -.17); c.lineTo(-.62, -.08); c.lineTo(-.45, -.05); c.fill();
      c.fillStyle = "#fff"; ell(c, -.33, -.18, .07, .07); c.fillStyle = INK; ell(c, -.35, -.17, .035, .035);
      line(c, .05, INK, [[-.42, -.29], [-.26, -.24]]);
      c.fillStyle = "#54648a"; c.beginPath(); if (up) { c.moveTo(-.1, .05); c.quadraticCurveTo(.02, -.5, .34, -.5); c.quadraticCurveTo(.4, -.1, .24, .1); } else { c.moveTo(-.12, .02); c.quadraticCurveTo(.1, .5, .4, .46); c.quadraticCurveTo(.44, .1, .24, 0); } c.fill();
    }));
  }
  /* ---- distance: sky, sun, clouds and two rows of rooftops ---- */
  let skyKey = "", sky;
  function backdrop(c, W, H, tile, cam, pal, t) {
    const k = pal[0] + pal[1] + H; if (k !== skyKey) { sky = c.createLinearGradient(0, 0, 0, H * .85); sky.addColorStop(0, pal[0]); sky.addColorStop(1, pal[1]); skyKey = k; }
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const dy = (Sim.BASE - cam.y) * tile;
    c.fillStyle = pal[1]; c.globalAlpha = .55; ell(c, W * .7, H * .3 + dy * .03, tile * 3.3, tile * 3.3); c.globalAlpha = .9; ell(c, W * .7, H * .3 + dy * .03, tile * 2.5, tile * 2.5);
    c.fillStyle = "#fff";
    for (let i = 0; i < 6; i++) {
      const span = W + tile * 10, x = ((hash(i + 40) * span + t * tile * .12 * (1 + i % 3) - cam.x * tile * .05) % span + span) % span - tile * 5, y = H * (.08 + .34 * hash(i + 70)) + dy * .05, s = tile * (.7 + hash(i) * .8);
      c.globalAlpha = .5 + .3 * hash(i + 9); c.beginPath(); for (const [d, q] of [[0, 1], [1.3, .7], [-1.2, .6]]) { c.moveTo(x + (d - q) * s, y); c.arc(x + d * s, y, s * q, Math.PI, 0); c.closePath(); } c.rect(x - s * 1.8, y - 1, s * 3.8, s * .22 + 1); c.fill();
    }
    c.globalAlpha = 1;
    town(c, W, H, tile, cam.x * .16, H * .56 + dy * .12, pal[2], 11, .9, null);
    town(c, W, H, tile, cam.x * .36, H * .72 + dy * .26, pal[3], 77, 1.25, pal[2]);
  }
  function town(c, W, H, tile, sx, base, col, seed, k, win) {
    const u = tile * k, step = 2.6; let i = Math.floor(sx / step) - 1; const end = (sx + W / u) / step + 1;
    c.fillStyle = col; c.fillRect(0, base, W, H);
    for (; i < end; i++) {
      const a = hash(i + seed), b = hash(i * 3 + seed), x = (i * step - sx) * u, w = (step * (.74 + a * .5)) * u, h = (1.2 + b * 3.4) * u, y = base - h;
      c.fillStyle = col; c.fillRect(x, y, w, h + 2);
      c.beginPath();
      if (a < .3) { c.moveTo(x - u * .2, y); c.lineTo(x + w / 2, y - u * 1.1); c.lineTo(x + w + u * .2, y); }
      else if (a < .48) { c.ellipse(x + w / 2, y, w * .4, u * .9, 0, Math.PI, 0); c.rect(x + w / 2 - u * .06, y - u * 1.5, u * .12, u); }
      else if (a < .72) { c.rect(x + w * .2, y - u * .9, u * .8, u * .7); c.moveTo(x + w * .2 - u * .1, y - u * .9); c.lineTo(x + w * .2 + u * .4, y - u * 1.4); c.lineTo(x + w * .2 + u * .9, y - u * .9); c.rect(x + w * .2 + u * .1, y - u * .3, u * .1, u * .3); c.rect(x + w * .2 + u * .6, y - u * .3, u * .1, u * .3); }
      else { c.rect(x + w * .65, y - u * .6, u * .4, u * .6); c.rect(x - u * .1, y - u * .12, w + u * .2, u * .2); }
      c.fill();
      if (win) { c.fillStyle = win; c.globalAlpha = .75; for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (hash(i * 31 + r * 7 + q) > .35) c.fillRect(x + w * (.16 + q * .27), y + u * (.45 + r * .85), u * .28, u * .42); c.globalAlpha = 1; }
    }
  }

  /* ---- the town you run on ---- */
  function building(c, r, pal, vb) {
    const i = r.i, col = pal[4][i % 3], alt = pal[4][(i + 1) % 3], h = vb - r.y; if (h <= 0) return;
    c.fillStyle = col; c.fillRect(r.x, r.y, r.w, h);
    const n = Math.max(1, Math.floor((r.w - .9) / 2.1)), pitch = r.w / n, arch = i % 2;
    for (let row = 0, y = r.y + 1.35; y < vb; y += 2.7, row++) {
      c.fillStyle = "rgba(255,255,255,.13)"; c.fillRect(r.x, y + 1.75, r.w, .13);
      for (let q = 0; q < n; q++) {
        const x = r.x + pitch * (q + .5), v = hash(i * 97 + row * 13 + q);
        c.fillStyle = pal[5]; if (arch) { c.beginPath(); c.moveTo(x - .47, y + 1.45); c.lineTo(x - .47, y + .3); c.arc(x, y + .3, .47, Math.PI, 0); c.lineTo(x + .47, y + 1.45); c.fill(); } else c.fillRect(x - .47, y - .08, .94, 1.52);
        c.fillStyle = v > .62 ? pal[1] : "rgba(45,14,50,.62)"; if (arch) { c.beginPath(); c.moveTo(x - .35, y + 1.33); c.lineTo(x - .35, y + .32); c.arc(x, y + .32, .35, Math.PI, 0); c.lineTo(x + .35, y + 1.33); c.fill(); } else c.fillRect(x - .35, y + .04, .7, 1.28);
        c.fillStyle = pal[5]; c.fillRect(x - .03, y, .06, 1.35); c.fillRect(x - .35, y + .62, .7, .06);
        if (v < .3) { c.fillStyle = alt; c.fillRect(x - .82, y - .02, .3, 1.4); c.fillRect(x + .52, y - .02, .3, 1.4); }
        else if (v < .42) { c.fillStyle = pal[6]; c.fillRect(x - .52, y + 1.36, 1.04, .26); c.fillStyle = "#58a13a"; ell(c, x - .28, y + 1.28, .2, .15); ell(c, x + .05, y + 1.22, .22, .2); ell(c, x + .32, y + 1.3, .18, .14); }
      }
    }
    c.fillStyle = "rgba(50,10,50,.17)"; c.fillRect(r.x + r.w - .75, r.y, .75, h); c.fillRect(r.x, r.y + .42, r.w, .22);
    c.fillStyle = "rgba(255,255,255,.22)"; c.fillRect(r.x, r.y, .14, h);
    cap(c, r.x, r.y, r.w, pal[5]);
  }
  function cap(c, x, y, w, col) {
    c.fillStyle = col; rr(c, x - .12, y, w + .24, .4, .1); c.fill();
    c.beginPath(); for (let i = 0; i < w * 2; i++) c.arc(x + .25 + i * .5, y + .38, .2, 0, Math.PI); c.fill();
    c.fillStyle = "rgba(60,15,40,.14)"; c.fillRect(x - .1, y + .28, w + .2, .1);
  }
  function block(c, r, pal, vb) {
    const h = Math.min(r.h, vb - r.y), alt = pal[4][(Math.floor(r.x) + 2) % 3]; if (h <= 0) return;
    c.fillStyle = alt; c.fillRect(r.x, r.y, r.w, r.h);
    c.fillStyle = "rgba(255,255,255,.16)"; for (let j = 0; j < h; j++) for (let i = (j % 2) * .5; i < r.w; i += 1) c.fillRect(r.x + i + .06, r.y + j + .1, Math.min(.88, r.w - i - .1), .36);
    c.fillStyle = "rgba(50,10,50,.2)"; c.fillRect(r.x + r.w - .3, r.y, .3, r.h);
    cap(c, r.x, r.y, r.w, pal[5]);
    c.fillStyle = "rgba(50,10,50,.28)"; c.fillRect(r.x, r.y + r.h - .16, r.w, .16);
  }
  function sign(c, r, pal, soup) {
    c.fillStyle = INK; c.fillRect(r.x + .3, r.y + r.h - .1, .16, 1.1); c.fillRect(r.x + r.w - .46, r.y + r.h - .1, .16, 1.1);
    c.fillStyle = pal[6]; rr(c, r.x, r.y, r.w, r.h, .2); c.fill();
    c.fillStyle = pal[5]; rr(c, r.x + .22, r.y + .22, r.w - .44, r.h - .95, .16); c.fill();
    const x = r.x + r.w / 2, y = r.y + r.h * .47; bowl(c, x, y, Math.min(1.15, r.w * .33), soup, pal[4][0]);
    c.strokeStyle = pal[4][0]; c.lineWidth = .13; for (const d of [-.45, 0, .45]) { c.beginPath(); c.moveTo(x + d, y - .5); c.quadraticCurveTo(x + d + .25, y - .8, x + d, y - 1.1); c.quadraticCurveTo(x + d - .2, y - 1.35, x + d, y - 1.55); c.stroke(); }
    c.save(); c.beginPath(); c.rect(r.x, r.y + r.h - .5, r.w, .5); c.clip(); c.fillStyle = "#fff"; c.fillRect(r.x, r.y + r.h - .5, r.w, .5); c.fillStyle = "#e4002b"; c.beginPath(); for (let i = -1; i < r.w + 1; i += .8) { c.moveTo(r.x + i, r.y + r.h); c.lineTo(r.x + i + .4, r.y + r.h); c.lineTo(r.x + i + .9, r.y + r.h - .5); c.lineTo(r.x + i + .5, r.y + r.h - .5); } c.fill(); c.restore();
  }
  function bowl(c, x, y, r, soup, col, tilt = 0) {
    c.save(); c.translate(x, y); c.rotate(tilt);
    c.fillStyle = col; c.beginPath(); c.moveTo(-r, 0); c.bezierCurveTo(-r * .95, r * .75, -r * .4, r * .85, 0, r * .85); c.bezierCurveTo(r * .4, r * .85, r * .95, r * .75, r, 0); c.fill();
    c.fillStyle = "rgba(50,10,40,.2)"; c.beginPath(); c.moveTo(-r, 0); c.bezierCurveTo(-r * .95, r * .75, -r * .4, r * .85, 0, r * .85); c.bezierCurveTo(-r * .3, r * .7, -r * .5, r * .3, -r * .5, 0); c.fill();
    c.fillStyle = "#fffaf0"; ell(c, 0, 0, r, r * .27); c.rotate(-tilt * .8); c.fillStyle = soup; ell(c, 0, r * .02, r * .84, r * .2);
    c.fillStyle = "rgba(255,255,255,.55)"; ell(c, r * .3, -r * .03, r * .2, r * .05); c.restore();
  }
  function awning(c, r, pal, vb, bounce) {
    const y = r.y + bounce * .35, w = r.w; c.fillStyle = INK; const foot = r.up > .9 ? r.y + r.up : vb;
    c.fillRect(r.x + .12, y + .3, .12, foot - y - .3); c.fillRect(r.x + w - .24, y + .3, .12, foot - y - .3);
    const n = w * 2, s = w / n;
    for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? "#fff" : pal[6]; c.beginPath(); c.moveTo(r.x + i * s, y); c.lineTo(r.x + (i + 1) * s, y); c.lineTo(r.x + (i + 1) * s, y + .5); c.arc(r.x + (i + .5) * s, y + .5, s / 2, 0, Math.PI); c.fill(); }
    c.fillStyle = "rgba(60,15,40,.18)"; c.fillRect(r.x, y + .36, w, .14); c.fillStyle = "#fffaf0"; rr(c, r.x - .08, y - .04, w + .16, .16, .08); c.fill();
  }
  function cracker(c, r, w, S, t) {
    for (let i = 0; i < r.w; i++) {
      const g = S.gone[Sim.key(r.x + i, r.y)]; let dy = 0, dx = 0, a = 1;
      if (g !== undefined && S.t < g + 2.5) { if (S.t < g) dx = Math.sin(t * 70 + i) * .05; else { const q = S.t - g; dy = 14 * q * q; a = q > 2.1 ? (q - 2.1) / .4 : Math.max(0, 1 - q * 1.6); if (q > 2.1) dy = 0; } }
      if (a <= 0) continue; c.globalAlpha = a; const x = r.x + i + dx, y = r.y + dy;
      c.fillStyle = "#c27f33"; rr(c, x + .02, y, .96, .5, .1); c.fill(); c.fillStyle = "#f3c26b"; rr(c, x + .02, y, .96, .38, .1); c.fill();
      c.fillStyle = "#c27f33"; for (const d of [.25, .5, .75]) ell(c, x + d, y + .19, .045, .045);
    }
    c.globalAlpha = 1;
  }
  function washing(c, z, pal, i, t, vb) {
    c.fillStyle = INK; c.fillRect(z.x1 - .08, z.y1 - .3, .16, 3); c.fillRect(z.x2 - .08, z.y2 - .3, .16, Math.min(vb - z.y2, 6));
    line(c, .09, INK, [[z.x1, z.y1], [z.x2, z.y2]]);
    const L = z.x2 - z.x1, cols = [pal[6], "#fff", pal[4][1], pal[4][0]];
    for (let q = 1.2, n = 0; q < L - 1; q += 1.55, n++) {
      const x = z.x1 + q, y = z.y1 + (z.y2 - z.y1) * q / L, v = Math.floor(hash(i * 9 + n) * 3), s = Math.sin(t * 2.4 + n) * .07;
      c.fillStyle = cols[(n + i) % 4]; c.beginPath();
      if (v === 0) { c.moveTo(x - .3, y); c.lineTo(x + .3, y); c.lineTo(x + .55, y + .28); c.lineTo(x + .38, y + .4); c.lineTo(x + .28 + s, y + .9); c.lineTo(x - .28 + s, y + .9); c.lineTo(x - .38, y + .4); c.lineTo(x - .55, y + .28); }
      else if (v === 1) { c.moveTo(x - .2, y); c.lineTo(x + .08, y); c.lineTo(x + .1 + s, y + .5); c.lineTo(x + .36 + s, y + .62); c.lineTo(x + .3 + s, y + .8); c.lineTo(x - .16 + s, y + .78); }
      else { c.moveTo(x - .5, y); c.lineTo(x + .5, y); c.lineTo(x + .5 + s, y + .7); c.lineTo(x - .5 + s, y + .7); }
      c.closePath(); c.fill();
    }
  }
  function steam(c, s, pal, t, vb) {
    c.fillStyle = pal[4][2]; c.fillRect(s.x + .2, s.y1 + .3, s.w - .4, Math.max(0, vb - s.y1)); c.fillStyle = "rgba(50,10,50,.2)"; c.fillRect(s.x + s.w - .7, s.y1 + .3, .5, Math.max(0, vb - s.y1)); cap(c, s.x + .1, s.y1, s.w - .2, pal[5]);
    c.fillStyle = "#fff"; const h = s.y1 - s.y0;
    for (let i = 0; i < 11; i++) { const u = (t * .85 + i / 11) % 1, x = s.x + s.w * (.2 + .6 * hash(i)) + Math.sin(t * 3 + i * 2) * .2; c.globalAlpha = .55 * (1 - u) * Math.min(1, u * 6); ell(c, x, s.y1 - u * h, .35 + u * .55, .45 + u * .5); }
    c.globalAlpha = 1;
  }

  /* ---- customers ---- */
  const FOLK = {
    radish: ["#f0477a", "#fff", 1, 1], mushroom: ["#fbead0", "#d9532c", 1, .9], egg: ["#fffdf5", "#ffc21f", .92, 1.12], garlic: ["#fff6ee", "#c9a7d6", 1.05, .95],
    carrot: ["#ff8a1f", "#e06a00", .75, 1.25], onion: ["#e9b44c", "#b9792a", 1.05, 1], potato: ["#c99b5f", "#9d7239", 1.15, .95], critic: ["#6b2f8a", "#2f7d32", .95, 1.35],
  };
  function customer(c, x, y, kind, t, happy) {
    const [a, b, kx, ky] = FOLK[kind], hop = happy ? Math.abs(Math.sin(t * 9)) * .4 : Math.abs(Math.sin(t * 2.4)) * .05;
    c.save(); c.translate(x, y - hop); c.lineCap = c.lineJoin = "round";
    line(c, .13, INK, [[-.22, -.25], [-.24, hop - .02]]); line(c, .13, INK, [[.22, -.25], [.24, hop - .02]]);
    c.save(); c.scale(kx, ky);
    c.fillStyle = a; c.beginPath(); c.moveTo(-.62, -.75); c.bezierCurveTo(-.66, .0, .66, .0, .62, -.75); c.bezierCurveTo(.58, -1.4, .22, -1.5, 0, -1.62); c.bezierCurveTo(-.22, -1.5, -.58, -1.4, -.62, -.75); c.fill();
    c.save(); c.clip(); c.fillStyle = "rgba(60,15,60,.15)"; c.beginPath(); c.ellipse(.5, -.5, .4, 1, .2, 0, TAU); c.fill();
    if (kind === "radish") { c.fillStyle = "#fff"; ell(c, 0, .02, .7, .3); } if (kind === "carrot") { line(c, .06, b, [[-.6, -.9], [-.3, -.88]]); line(c, .06, b, [[.6, -.3], [.3, -.32]]); line(c, .06, b, [[-.6, -.25], [-.38, -.24]]); }
    if (kind === "onion" || kind === "garlic") for (const d of [-.35, 0, .35]) { c.strokeStyle = b; c.lineWidth = .04; c.beginPath(); c.moveTo(0, -1.6); c.quadraticCurveTo(d * 2.2, -.8, d, -.1); c.stroke(); }
    if (kind === "potato") { c.fillStyle = b; ell(c, -.38, -1.1, .07, .05); ell(c, .4, -.95, .06, .05); ell(c, .1, -.2, .07, .05); } c.restore();
    if (kind === "mushroom") { c.fillStyle = b; c.beginPath(); c.moveTo(-1, -1.02); c.bezierCurveTo(-.95, -2, .95, -2, 1, -1.02); c.quadraticCurveTo(0, -.82, -1, -1.02); c.fill(); c.fillStyle = "#fff"; ell(c, -.4, -1.4, .16, .12); ell(c, .28, -1.55, .18, .12); ell(c, .62, -1.2, .12, .09); }
    if (["radish", "carrot", "critic"].includes(kind)) { c.fillStyle = "#3f9b3a"; for (const d of [-.5, 0, .5]) { c.save(); c.translate(0, -1.5); c.rotate(d + Math.sin(t * 3) * .05); ell(c, 0, -.32, .12, .36); c.restore(); } }
    if (kind === "onion" || kind === "garlic") line(c, .14, b, [[0, -1.56], [.06, -1.85]]);
    if (kind === "egg") { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-.6, -1.12); c.quadraticCurveTo(0, -1.0, .6, -1.12); c.quadraticCurveTo(.5, -1.62, 0, -1.66); c.quadraticCurveTo(-.5, -1.62, -.6, -1.12); c.fill(); c.fillStyle = b; ell(c, 0, -1.6, .26, .16); }
    c.restore();
    const fy = -.86 * ky; c.fillStyle = INK; if (happy) { c.strokeStyle = INK; c.lineWidth = .07; for (const d of [-.32, .02]) { c.beginPath(); c.arc(d, fy, .1, Math.PI, 0); c.stroke(); } } else { ell(c, -.3, fy, .075, .1); ell(c, .04, fy, .075, .1); }
    c.fillStyle = "#c92a3c"; c.beginPath(); c.arc(-.13, fy + .2, happy ? .17 : .09, 0, Math.PI); c.fill();
    if (kind === "critic") { c.strokeStyle = "#ffd84d"; c.lineWidth = .05; c.beginPath(); c.arc(.05, fy, .19, 0, TAU); c.stroke(); line(c, .06, INK, [[-.42, fy - .24], [-.2, fy - .16]]); }
    c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-.4, -.6 * ky); c.lineTo(.36, -.6 * ky); c.lineTo(-.02, -.18); c.fill(); c.restore();
  }
  function table(c, x, y, pal) { c.fillStyle = INK; c.fillRect(x - .06, y - .8, .12, .8); c.fillRect(x - .4, y - .1, .8, .1); c.fillStyle = pal[6]; c.beginPath(); c.moveTo(x - .85, y - .9); c.lineTo(x + .85, y - .9); c.lineTo(x + .75, y - .45); c.quadraticCurveTo(x, y - .7, x - .75, y - .45); c.fill(); c.fillStyle = "#fffaf0"; rr(c, x - .92, y - .98, 1.84, .16, .08); c.fill(); }

  function world(c, v, w, S, pal, soup, t, fx) {
    const { x0, x1, y1: vb } = v, hit = (x, wd) => x < x1 + 1 && x + wd > x0 - 1;
    for (const s of w.steams) if (hit(s.x, s.w)) steam(c, s, pal, t, vb);
    for (const r of w.rects) if (r.kind === "awning" && hit(r.x, r.w)) awning(c, r, pal, vb, fx.bounce(r));
    for (const r of w.roofs) if (hit(r.x, r.w)) building(c, r, pal, vb);
    for (const r of w.rects) if (hit(r.x, r.w)) { if (r.kind === "block") block(c, r, pal, vb); else if (r.kind === "sign") sign(c, r, pal, soup); else if (r.kind === "cracker") cracker(c, r, w, S, t); }
    w.zips.forEach((z, i) => { if (hit(z.x1, z.x2 - z.x1)) washing(c, z, pal, i, t, vb); });
    if (w.goal && hit(w.goal.x, 6)) { const g = w.goal; table(c, g.x + 1.7, g.y, pal); customer(c, g.x + 3.5, g.y, fx.kind, t, S.done); if (S.done && fx.served >= 1) bowl(c, g.x + 1.7, g.y - 1.32, .42, soup, "#fff"); }
    const a = Math.floor(x0) - 1, b = Math.ceil(x1) + 1, row0 = Math.max(0, Math.floor(v.y0)), row1 = Math.min(Sim.ROWS, Math.ceil(vb));
    for (let i = a; i < b; i++) {
      const col = w.cols[i]; if (col) for (let j = row0; j < row1; j++) if (col[j] === Sim.CRATE && S.gone[Sim.key(i, j)] === undefined) c.drawImage(SP().crate.cv, i - .16, j - .16, 1.32, 1.32);
      const L = w.things[i]; if (!L) continue;
      for (const o of L) {
        if (Math.floor(o.x) !== i) continue; const g = S.gone[o.id]; if (g !== undefined && !(g > 0 && S.t >= g)) continue;
        const bob = Math.sin(t * 4 + o.x) * .06;
        if (o.type === "chili") put(c, SP().chili, o.x, o.y + bob); else if (o.type === "lime") put(c, SP().lime, o.x, o.y + bob, 1.05, t * 1.4); else if (o.type === "star") put(c, SP().star, o.x, o.y + bob, 1 + Math.sin(t * 5) * .05, t * .8);
        else if (o.type === "fork") put(c, SP().fork, o.x, o.y - .02); else if (o.type === "pigeon") put(c, SP().pigeon[Math.floor(t * 9 + o.x) % 2], o.x, o.y + Math.sin(S.t * 3 + o.ph) * .22);
        else if (o.type === "turn") { const l = o.dir; c.fillStyle = "#fffaf0"; rr(c, o.x - .55, o.y - .45, 1.1, .9, .2); c.fill(); c.fillStyle = "#e4002b"; c.beginPath(); c.moveTo(o.x + l * .35, o.y); c.lineTo(o.x - l * .02, o.y - .3); c.lineTo(o.x - l * .02, o.y - .11); c.lineTo(o.x - l * .35, o.y - .11); c.lineTo(o.x - l * .35, o.y + .11); c.lineTo(o.x - l * .02, o.y + .11); c.lineTo(o.x - l * .02, o.y + .3); c.fill(); }
      }
    }
  }
  const SP = () => S;

  /* ---- our runner: a dumpling with a bowl on its head ---- */
  function hero(c, S, a, soup, t) {
    const low = Math.max(0, Math.min(1, a.low)), air = !S.ground && S.zip < 0, dashing = S.dash > 0;
    if (S.inv > 0 && S.inv < 1.2 && Math.floor(t * 14) % 2) c.globalAlpha = .45;
    /* scarf */
    c.lineCap = c.lineJoin = "round"; const sc = a.scarf; c.strokeStyle = "#e4002b";
    for (let i = 1; i < sc.length; i++) { c.lineWidth = .26 - i * .022; c.beginPath(); c.moveTo(sc[i - 1].x, sc[i - 1].y); c.lineTo(sc[i].x, sc[i].y); c.stroke(); }
    c.save(); c.translate(S.x, S.y); c.scale(S.dir * 1.16, 1.16);
    const p = a.run, legs = air ? (S.dive ? [[.1, .02], [-.1, .02]] : S.vy < 0 ? [[.24, -.16], [-.2, -.02]] : [[.2, -.06], [-.26, -.14]]) : S.zip >= 0 ? [[.24, 0], [-.22, 0]] : low > .5 ? [[.62, -.1], [.5, -.02]] : S.wall && S.ground ? [[Math.sin(p) * .16, -.06], [-Math.sin(p) * .16, -.02]] : [[Math.sin(p) * .4, -Math.max(0, Math.cos(p)) * .26], [-Math.sin(p) * .4, -Math.max(0, -Math.cos(p)) * .26]];
    for (const [i, L] of legs.entries()) { line(c, .13, i ? "#5e2540" : INK, [[i ? -.1 : .12, -.3], [L[0], L[1] - .08]]); c.fillStyle = i ? "#a8001f" : "#e4002b"; ell(c, L[0] + .06, L[1] - .08, .16, .1); }
    const lean = dashing ? .5 : low > .5 ? -.45 : S.zip >= 0 ? -.12 : S.dive ? .1 : air ? Math.max(-.2, Math.min(.2, S.vy * .012)) : .13;
    const sx = a.sx * (dashing ? 1.16 : 1), sy = a.sy * (dashing ? .88 : 1) * (1 - low * .3), bob = air ? 0 : Math.abs(Math.sin(p)) * .07;
    c.translate(0, -.16 - bob + low * .06); c.rotate(lean * .7); c.save(); c.scale(sx, sy);
    const g = c.createLinearGradient(-.3, 0, .3, -.8); g.addColorStop(0, "#f2cd97"); g.addColorStop(1, "#fff7e6");
    c.fillStyle = g; c.beginPath(); c.moveTo(-.5, -.3); c.bezierCurveTo(-.54, .12, .54, .12, .5, -.3); c.bezierCurveTo(.47, -.66, .22, -.72, .12, -.86); c.quadraticCurveTo(0, -.74, -.12, -.86); c.bezierCurveTo(-.22, -.72, -.47, -.66, -.5, -.3); c.fill();
    c.strokeStyle = "#d9a868"; c.lineWidth = .045; for (const d of [-.3, -.1, .12, .32]) { c.beginPath(); c.moveTo(d * .3, -.78); c.quadraticCurveTo(d * .9, -.68, d * 1.1, -.55); c.stroke(); }
    c.fillStyle = "#e4002b"; c.beginPath(); c.moveTo(-.49, -.2); c.quadraticCurveTo(0, -.02, .49, -.2); c.lineTo(.46, -.07); c.quadraticCurveTo(0, .12, -.46, -.07); c.fill();
    c.fillStyle = "#ff9d86"; ell(c, .02, -.27, .07, .045); ell(c, .42, -.28, .06, .045);
    c.fillStyle = INK; const blink = Math.sin(t * 1.7) > .985; if (S.stun > 0) { line(c, .05, INK, [[.06, -.44], [.18, -.34]]); line(c, .05, INK, [[.18, -.44], [.06, -.34]]); line(c, .05, INK, [[.28, -.44], [.4, -.34]]); line(c, .05, INK, [[.4, -.44], [.28, -.34]]); } else { ell(c, .12, -.4, .052, blink ? .012 : .082); ell(c, .33, -.4, .052, blink ? .012 : .082); c.fillStyle = "#fff"; if (!blink) { ell(c, .135, -.43, .02, .026); ell(c, .345, -.43, .02, .026); } }
    if (dashing || S.pace > .7) { line(c, .05, INK, [[.03, -.56], [.17, -.51]]); line(c, .05, INK, [[.42, -.56], [.29, -.51]]); }
    c.fillStyle = "#c92a3c"; c.beginPath(); c.arc(.225, -.31, air ? .07 : .05, 0, Math.PI); c.fill();
    c.restore();
    const by = -.98 * sy; if (!a.served) { line(c, .1, "#f2cd97", [[-.38, -.36 * sy], [-.44, by + .2]]); line(c, .1, "#fff1d8", [[.4, -.4 * sy], [.44, by + .2]]); bowl(c, 0, by, .46, soup, "#2b6cb0", -lean * .7 + a.slosh); }
    c.restore(); c.globalAlpha = 1;
  }
  function ghost(c, x, y, d) { c.save(); c.globalAlpha = .38; c.translate(x, y - .1); c.scale(d, 1); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-.5, -.3); c.bezierCurveTo(-.54, .12, .54, .12, .5, -.3); c.bezierCurveTo(.47, -.66, .22, -.72, 0, -.86); c.bezierCurveTo(-.22, -.72, -.47, -.66, -.5, -.3); c.fill(); c.beginPath(); c.arc(0, -1, .44, 0, Math.PI); c.fill(); c.fillStyle = INK; ell(c, .12, -.4, .05, .08); ell(c, .33, -.4, .05, .08); c.restore(); }
  return { prepare, backdrop, world, hero, ghost, bowl, ell, hash };
})();

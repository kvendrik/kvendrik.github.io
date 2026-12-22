"use strict";
/* Physics and world building. No drawing here, so it also runs in Node for the level solver.
   Units are tiles and seconds. y points down; a roof of height 0 sits at y = BASE. */
const Sim = (() => {
  const DT = 1 / 120, BASE = 70, ROWS = 110;
  const AIR = 0, SOLID = 1, CRATE = 2, PLANK = 3, SPRING = 4, CRUMB = 5;
  const HW = 0.34, TALL = 1.3, LOW = 0.8;
  const RUN = 8.4, BOIL = 2.2, JUMP = 15.2, KICK = 14.4, SUPER = 19.5, BOUNCE = 21, DASH = 20, DIVE = 26, ZIP = 13.5;
  const HOT = 90, COLD = 30;

  const newWorld = (drain = 0.6) => ({ cols: [], things: {}, n: 0, rects: [], roofs: [], zips: [], hints: [], steams: [], goal: null, X: 0, drain });

  /* ---- builder: a cursor that lays roofs left to right ---- */
  function builder(w) {
    let H = 0, ox = 0, rw = 0;
    const col = x => w.cols[x] || (w.cols[x] = new Uint8Array(ROWS));
    const y = up => BASE - H - up;
    const fill = (x, yTop, wd, h, t) => { for (let i = x; i < x + wd; i++) { const c = col(i); for (let j = yTop; j < Math.min(ROWS, yTop + h); j++) c[j] = t; } };
    const thing = (type, x, yy, o = {}) => {
      const t = { id: "t" + w.n++, type, x, y: yy, w: o.w || 0.45, h: o.h || 0.45, ...o };
      for (let i = Math.floor(x - t.w); i <= Math.floor(x + t.w); i++) (w.things[i] || (w.things[i] = [])).push(t);
      return t;
    };
    const k = {
      get w() { return rw; }, get H() { return H; },
      r(wd, dh = 0) {
        H += dh; ox = w.X; rw = wd;
        fill(ox, BASE - H, wd, ROWS, SOLID);
        w.roofs.push({ x: ox, w: wd, y: BASE - H, i: w.roofs.length });
        w.X += wd; return k;
      },
      g(n) { w.X += n; return k; },
      c(dx, up, n = 1, sx = 1, sy = 0) { for (let i = 0; i < n; i++) thing("chili", ox + dx + i * sx + .5, y(up + i * sy), { w: .55, h: .6 }); return k; },
      arc(dx, n = 5, len = 6, hgt = 2.5) { for (let i = 0; i < n; i++) { const u = (i + .5) / n; thing("chili", ox + dx + u * len, y(.7 + hgt * 4 * u * (1 - u)), { w: .55, h: .6 }); } return k; },
      lm(dx, up) { thing("lime", ox + dx + .5, y(up), { w: .7, h: .8 }); return k; },
      st(dx, up) { w.stars = (w.stars || 0); thing("star", ox + dx + .5, y(up), { w: .7, h: .7, bit: w.stars++ }); return k; },
      sp(dx, n = 1, up = 0) { for (let i = 0; i < n; i++) thing("fork", ox + dx + i + .5, y(up + .4), { w: .22, h: .3 }); return k; },
      pg(dx, up, n = 1, sx = 3) { for (let i = 0; i < n; i++) thing("pigeon", ox + dx + i * sx + .5, y(up + .5), { w: .45, h: .42, ph: i * 1.3 }); return k; },
      cr(dx, up, wd, h) { fill(ox + dx, y(up + h), wd, h, CRATE); return k; },
      wl(dx, up, wd, h) { fill(ox + dx, y(up + h), wd, h, SOLID); w.rects.push({ kind: "block", x: ox + dx, y: y(up + h), w: wd, h }); return k; },
      bb(dx, wd, h = 5) { fill(ox + dx, y(1 + h), wd, h, SOLID); w.rects.push({ kind: "sign", x: ox + dx, y: y(1 + h), w: wd, h }); return k; },
      pl(dx, up, wd) { fill(ox + dx, y(up), wd, 1, PLANK); w.rects.push({ kind: "plank", x: ox + dx, y: y(up), w: wd, h: .3 }); return k; },
      aw(dx, up, wd = 2) { fill(ox + dx, y(up), wd, 1, SPRING); w.rects.push({ kind: "awning", x: ox + dx, y: y(up), w: wd, h: 1, up }); return k; },
      cb(dx, up, wd) { fill(ox + dx, y(up), wd, 1, CRUMB); w.rects.push({ kind: "cracker", x: ox + dx, y: y(up), w: wd, h: .45 }); return k; },
      zip(dx1, up1, dx2, up2) { w.zips.push({ x1: ox + dx1, y1: y(up1), x2: ox + dx2, y2: y(up2) }); return k; },
      tn(dx, up, dir, hh = 1.4) { thing("turn", ox + dx + .5, y(up + hh / 2), { w: .6, h: hh, dir }); return k; },
      cp(dx, up, dir = 1) { thing("save", ox + dx + .5, y(up + .8), { w: .6, h: 1, sx: ox + dx + .5, sy: y(up), dir }); return k; },
      sm(dx, wd, up0, up1) { const s = { x: ox + dx, w: wd, y0: y(up1), y1: y(up0) }; w.steams.push(s); return k; },
      hint(dx, up, text) { w.hints.push({ x: ox + dx, y: y(up), text }); return k; },
      goal(dx) { w.goal = { x: ox + dx, y: BASE - H }; thing("goal", ox + dx, y(1.5), { w: .5, h: 8 }); return k; },
      /* two walls to kick between; the next roof starts h higher */
      shaft(h, gap = 3) { const L = rw - gap - 1; k.wl(L, 2, 1, h); for (let i = 0; i < Math.floor(h / 2); i++) k.c(rw - gap + (i % 2 ? .3 : gap - 1.3), 2.6 + i * 2); return k; },
    };
    return k;
  }

  /* ---- player state ---- */
  function newState(w) {
    const r = w.roofs[0];
    return {
      t: 0, x: r.x + 1.5, y: r.y, vx: 0, vy: 0, dir: 1, main: 1, h: TALL,
      ground: true, coy: 0, buf: 0, j: false, s: false, dash: 0, can: 1, slide: 0, sliding: false, dive: false, diveT: 0,
      wall: 0, wc: 0, wd: 1, inv: 0, stun: 0, dc: 0, spr: false, zip: -1, zc: 0, steam: false,
      pace: 0, heat: HOT, gone: {}, cp: { x: r.x + 1.5, y: r.y, d: 1 }, r: 0, out: 0, chilies: 0, stars: 0, falls: 0, done: false, cold: false, ev: null,
    };
  }
  const clone = S => ({ ...S, gone: { ...S.gone }, ev: null });
  const key = (x, y) => x + "," + y;
  const tile = (w, S, x, y) => {
    const c = w.cols[x]; if (!c || y < 0 || y >= ROWS) return AIR;
    const t = c[y];
    if (t === CRATE) return S.gone[key(x, y)] !== undefined ? AIR : t;
    if (t === CRUMB) { const g = S.gone[key(x, y)]; return g !== undefined && S.t >= g && S.t < g + 2.5 ? AIR : t; }
    return t;
  };
  const hard = t => t === SOLID || t === CRATE;
  const box = (w, S, x, yFeet, h, test = hard) => {
    for (let i = Math.floor(x - HW + 1e-6); i <= Math.floor(x + HW - 1e-6); i++)
      for (let j = Math.floor(yFeet - h + 1e-6); j <= Math.floor(yFeet - 1e-6); j++) if (test(tile(w, S, i, j))) return true;
    return false;
  };
  const say = (S, a, x = S.x, y = S.y) => { if (S.ev) S.ev.push([a, x, y]); };
  const smash = (w, S, x, y, h) => {
    let n = 0;
    for (let i = Math.floor(x - HW); i <= Math.floor(x + HW); i++)
      for (let j = Math.floor(y - h + 1e-6); j <= Math.floor(y - 1e-6); j++)
        if (tile(w, S, i, j) === CRATE) { S.gone[key(i, j)] = 0; n++; say(S, "smash", i + .5, j + .5); }
    if (n) boost(S, .06);
    return n;
  };
  const boost = (S, a) => { const b = S.pace; S.pace = Math.min(1, b + a); if (b < 1 && S.pace >= 1) say(S, "boil"); };
  const hurt = (S, cost) => { if (S.inv > 0) return; S.heat -= cost; S.inv = 1.3; S.stun = .3; S.pace = 0; S.vy = -12; S.spr = true; S.dash = 0; S.dive = false; S.zip = -1; S.ground = false; S.coy = 0; say(S, "hurt"); };

  function step(S, w, jump, slide) {
    if (S.done || S.cold) return;
    S.t += DT;
    const jp = jump && !S.j, jr = !jump && S.j, sp = slide && !S.s;
    S.j = jump; S.s = slide;
    S.heat -= (w.endless ? Math.min(5, 1.5 + S.t * .02) * w.drain : w.drain) * DT;
    if (S.heat <= COLD) { S.heat = COLD; S.cold = true; say(S, "cold"); return; }
    if (w.more && w.X < S.x + 40) w.more(S.x);
    if (S.out > 0) {
      S.out -= DT;
      if (S.out <= 0) {
        const c = S.cp;
        Object.assign(S, { x: c.x, y: c.y, vx: 0, vy: 0, dir: c.d, main: c.d, h: TALL, ground: true, can: 1, inv: 1, stun: 0, dash: 0, dc: 0, dive: false, sliding: false, slide: 0, spr: false, zip: -1, wc: 0, buf: 0, wall: 0 });
        for (const q in S.gone) if (S.gone[q] > 0) delete S.gone[q];
        say(S, "back");
      }
      return;
    }
    S.inv -= DT; S.stun -= DT; S.zc -= DT; S.diveT -= DT; S.wc -= DT; S.dc -= DT; S.slide -= DT;
    S.pace = Math.max(0, S.pace - .05 * DT);
    S.coy = S.ground ? .09 : S.coy - DT;
    S.buf = jp ? .13 : S.buf - DT;
    const run = RUN + BOIL * S.pace;

    /* jump button */
    if (S.buf > 0) {
      const roomy = S.h >= TALL || !box(w, S, S.x, S.y, TALL);
      if (S.zip >= 0) { S.zip = -1; S.zc = .25; S.vy = -JUMP; S.buf = 0; S.coy = 0; S.can = 1; S.spr = false; say(S, "jump"); }
      else if (S.coy > 0 && roomy) {
        const big = S.diveT > 0;
        S.vy = big ? -SUPER : -JUMP; S.spr = big; S.ground = false; S.coy = 0; S.buf = 0; S.sliding = false; S.slide = 0; S.diveT = 0;
        if (big) boost(S, .15);
        say(S, big ? "super" : "jump");
      } else if (S.wc > 0 && !S.ground) {
        S.dir = -S.wd; S.vx = S.dir * run; S.vy = -KICK; S.wc = 0; S.buf = 0; S.can = 1; S.spr = false; S.dive = false; S.wall = 0;
        boost(S, .05); say(S, "kick");
      } else if (jp && S.can > 0 && S.dc <= 0 && !S.ground && S.coy <= 0) {
        /* a press just above a floor or beside a wall is meant as a jump or a kick: keep it buffered */
        const floor = S.vy > 4 && box(w, S, S.x, S.y + S.vy * .07, .3, t => t !== AIR);
        const side = box(w, S, S.x + S.dir * .55, S.y - .2, .7, t => t === SOLID);
        if (!floor && !side) { S.dash = .17; S.dc = .47; S.can = 0; S.vy = 0; S.buf = 0; S.dive = false; S.spr = false; say(S, "dash"); }
      }
    }
    if (jr && S.vy < -6 && !S.spr) S.vy *= .45;

    /* slide button */
    if (sp) {
      if (S.ground) { S.slide = .34; say(S, "slide"); }
      else if (!S.dive && S.zip < 0) { S.dive = true; S.dash = 0; S.spr = false; S.vy = DIVE; say(S, "dive"); }
      else if (S.zip >= 0) { S.zip = -1; S.zc = .25; S.dive = true; S.vy = DIVE; }
    }
    const was = S.sliding;
    S.sliding = S.ground && (S.slide > 0 || slide);
    if (S.sliding && !was) say(S, "slide");
    const want = S.sliding ? LOW : TALL;
    if (want < S.h) S.h = want; else if (S.h < want && !box(w, S, S.x, S.y, TALL)) S.h = TALL;
    if (S.h < TALL && S.ground) S.sliding = true;

    /* zip line */
    if (S.zip >= 0) {
      const z = w.zips[S.zip], L = Math.hypot(z.x2 - z.x1, z.y2 - z.y1), ux = (z.x2 - z.x1) / L, uy = (z.y2 - z.y1) / L;
      S.x += ux * ZIP * DT; S.y += uy * ZIP * DT; S.dir = Math.sign(ux); S.vx = ux * ZIP; S.vy = uy * ZIP;
      if ((S.x - z.x2) * S.dir >= 0) { S.zip = -1; S.zc = .25; S.coy = .1; S.can = 1; S.vy = Math.min(0, S.vy); }
      touch(S, w); return;
    }

    /* sideways */
    const goalV = S.dir * (S.dash > 0 ? DASH : S.stun > 0 ? run * .4 : S.sliding ? run * 1.14 : S.dive ? run * .7 : run);
    const acc = (S.dash > 0 ? 900 : 120) * DT;
    S.vx += Math.max(-acc, Math.min(acc, goalV - S.vx));
    let nx = S.x + S.vx * DT;
    S.wall = 0;
    if (box(w, S, nx, S.y, S.h)) {
      if (S.dash > 0 || S.sliding || S.dive) smash(w, S, nx, S.y, S.h);
      if (box(w, S, nx, S.y, S.h)) {
        const d = Math.sign(S.vx) || S.dir, front = Math.floor(nx + d * HW);
        const top = Math.floor(S.y - 1e-6);
        if (!S.ground && S.y - top <= .42 && S.vy > -9 && !box(w, S, nx, top, S.h)) { S.y = top; S.vy = Math.max(0, S.vy); }
        else {
          nx = d > 0 ? front - HW : front + 1 + HW;
          S.vx = 0; S.dash = 0;
          let solid = false;
          for (let j = Math.floor(S.y - S.h + 1e-6); j <= Math.floor(S.y - 1e-6); j++) if (tile(w, S, front, j) === SOLID) solid = true;
          if (solid) { S.wall = d; S.wd = d; if (!S.ground) S.wc = .11; }
        }
      }
    }
    S.x = nx;

    /* up and down */
    S.steam = false;
    for (const s of w.steams) if (S.x > s.x && S.x < s.x + s.w && S.y > s.y0 && S.y - .6 < s.y1) S.steam = true;
    if (S.dash > 0) { S.dash -= DT; S.vy = 0; }
    else if (S.steam && !S.dive) { S.vy = Math.max(-13, S.vy - 95 * DT); S.can = 1; S.spr = true; }
    else if (!S.dive) {
      S.vy += (S.vy < 0 ? 38 : 54) * DT;
      if (S.wall && S.vy > 4) S.vy = Math.max(4, S.vy - 160 * DT);
      if (S.vy > 22) S.vy = 22;
    }
    const py = S.y; let ny = S.y + S.vy * DT;
    const wasGround = S.ground; S.ground = false;
    if (S.vy >= 0) {
      const row = Math.floor(ny + 1e-6);
      if (S.dive) smash(w, S, S.x, ny, .3);
      if (row >= py - 1e-4) {
        let hit = AIR;
        for (let i = Math.floor(S.x - HW + 1e-6); i <= Math.floor(S.x + HW - 1e-6); i++) {
          const t = tile(w, S, i, row);
          if (t === AIR) continue;
          if (t === CRUMB) { const q = key(i, row), v = S.gone[q]; if (v === undefined || S.t >= v + 2.5) { S.gone[q] = S.t + .32; say(S, "crack", i + .5, row); } }
          if (hit === AIR || t === SPRING) hit = t;
        }
        if (hit !== AIR) {
          ny = row;
          if (hit === SPRING) { S.vy = -BOUNCE; S.spr = true; S.can = 1; S.dive = false; S.coy = 0; S.dir = S.main; boost(S, .06); say(S, "spring"); }
          else {
            if (!wasGround) { say(S, S.dive ? "shock" : "land"); if (S.dive) S.diveT = .2; S.dir = S.main; }
            S.vy = 0; S.ground = true; S.can = 1; S.dive = false; S.spr = false;
          }
        }
      }
    } else if (box(w, S, S.x, ny, S.h)) {
      const top = Math.floor(ny - S.h) + 1; let ok = false;
      for (const d of [.18, -.18, .36, -.36]) if (!box(w, S, S.x + d, ny, S.h)) { S.x += d; ok = true; break; }
      if (!ok) { ny = Math.max(ny, top + S.h); S.vy = 0; }
    }
    S.y = ny;

    if (!S.ground && S.vy >= 0 && S.zc <= 0) for (let i = 0; i < w.zips.length; i++) {
      const z = w.zips[i], u = (S.x - z.x1) / (z.x2 - z.x1);
      if (u < 0 || u > .96) continue;
      const ly = z.y1 + u * (z.y2 - z.y1);
      if (py <= ly + .12 && S.y >= ly - .02) { S.zip = i; S.y = ly; S.dive = false; S.can = 1; S.spr = false; S.main = S.dir = Math.sign(z.x2 - z.x1); boost(S, .1); say(S, "zip"); break; }
    }

    /* last roof stood on is where a fall sends you back to */
    if (S.ground) for (let i = Math.max(0, S.r - 1); i < Math.min(w.roofs.length, S.r + 5); i++) {
      const r = w.roofs[i];
      if (i > S.r && r.y === S.y && S.x > r.x - HW && S.x < r.x + r.w + HW) { S.r = i; if (r.w >= 6) S.cp = { x: r.x + 1.2, y: r.y, d: 1 }; }
    }
    let kill = -1;
    for (let i = Math.max(0, S.r - 1); i < Math.min(w.roofs.length, S.r + 4); i++) kill = Math.max(kill, w.roofs[i].y);
    if (S.y > kill + 4.5) { S.out = .5; S.heat -= 7; S.pace = 0; S.falls++; say(S, "fall"); return; }
    touch(S, w);
  }

  function touch(S, w) {
    const c = Math.floor(S.x), cy = S.y - S.h / 2;
    for (let i = c - 1; i <= c + 1; i++) {
      const L = w.things[i]; if (!L) continue;
      for (const t of L) {
        const gn = S.gone[t.id]; if (gn !== undefined && !(gn > 0 && S.t >= gn)) continue;
        const ty = t.type === "pigeon" ? t.y + Math.sin(S.t * 3 + t.ph) * .22 : t.y;
        if (Math.abs(S.x - t.x) > t.w + HW || Math.abs(cy - ty) > t.h + S.h / 2) continue;
        switch (t.type) {
          case "chili": S.gone[t.id] = 0; S.heat = Math.min(HOT, S.heat + .8); S.chilies++; boost(S, .025); say(S, "chili", t.x, t.y); break;
          case "star": S.gone[t.id] = 0; S.stars |= 1 << t.bit; boost(S, .2); say(S, "star", t.x, t.y); break;
          case "lime": S.gone[t.id] = S.t + 2; S.can = 1; S.dc = 0; S.dash = 0; if (!S.ground) { S.vy = -10; S.spr = true; S.dive = false; } boost(S, .06); say(S, "lime", t.x, t.y); break;
          case "fork": hurt(S, 5); break;
          case "pigeon":
            if (S.inv > 0 && S.stun > 0) break;
            S.gone[t.id] = 0; say(S, "coo", t.x, ty);
            if (S.dash > 0 || S.sliding) { S.can = 1; boost(S, .12); }
            else if (S.vy > 0 && S.y < ty + .55) { S.vy = S.dive ? -18 : -15; S.spr = true; S.dive = false; S.can = 1; boost(S, .12); say(S, "stomp"); }
            else hurt(S, 5);
            break;
          case "turn": if (S.main !== t.dir) { S.main = S.dir = t.dir; say(S, "turn"); } break;
          case "save": if (S.cp.x !== t.sx) S.cp = { x: t.sx, y: t.sy, d: t.dir }; break;
          case "goal": S.done = true; say(S, "done"); break;
        }
      }
    }
  }
  return { DT, BASE, ROWS, AIR, SOLID, CRATE, PLANK, SPRING, CRUMB, HOT, COLD, TALL, LOW, HW, newWorld, builder, newState, clone, step, tile, key };
})();
if (typeof module !== "undefined") module.exports = Sim;

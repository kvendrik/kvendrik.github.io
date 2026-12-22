"use strict";
/* Everything you hear is synthesised here: effects plus an eight-bar tune that thickens with pace. */
const Sound = (() => {
  let ac, out, mus, noiseBuf, timer, step = 0, next = 0, on = true, playing = false, pace = 0, tr = 0, bpm = 164;
  const f = n => 110 * Math.pow(2, n / 12);
  function wake() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { ac = new AC(); } catch { return; }
      out = ac.createGain(); out.gain.value = on ? .55 : 0;
      const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
      mus = ac.createGain(); mus.gain.value = .5; mus.connect(out);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== "running") ac.resume().catch(() => {});
  }
  function tone(type, a, b, dur, vol, t = ac.currentTime, to = out) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(a, t); if (b !== a) o.frequency.exponentialRampToValueAtTime(b, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + .02);
  }
  function hiss(a, b, dur, vol, q = 1, t = ac.currentTime, to = out, type = "bandpass") {
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(a, t); fl.frequency.exponentialRampToValueAtTime(b, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    s.connect(fl); fl.connect(g); g.connect(to); s.start(t, Math.random() * .5, dur + .02);
  }
  let run = 0, lastC = 0;
  const penta = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
  const FX = {
    jump: () => tone("triangle", 290, 640, .13, .3),
    super: () => { tone("triangle", 240, 1100, .26, .35); hiss(500, 3000, .2, .15); },
    kick: () => { tone("square", 200, 480, .09, .13); hiss(1800, 600, .07, .25); },
    dash: () => hiss(700, 4200, .19, .5, 1.4),
    dive: () => tone("sawtooth", 720, 130, .16, .12),
    shock: () => { tone("sine", 150, 45, .2, .6); hiss(400, 120, .16, .4); },
    land: () => hiss(420, 200, .05, .13),
    slide: () => hiss(2600, 900, .22, .16, .8),
    spring: () => { tone("sine", 190, 760, .24, .38); tone("triangle", 380, 1500, .2, .1); },
    zip: () => hiss(1500, 5200, .5, .12, 6),
    smash: () => { hiss(900, 200, .16, .45, .7); tone("square", 170, 60, .1, .14); },
    coo: () => { tone("sine", 620, 430, .12, .22); hiss(2400, 1200, .1, .15); },
    stomp: () => tone("triangle", 220, 680, .14, .3),
    lime: () => { tone("sine", 520, 1040, .12, .28); tone("sine", 780, 1560, .16, .2, ac.currentTime + .05); },
    chili: () => { const t = ac.currentTime; run = t - lastC < .7 ? Math.min(10, run + 1) : 0; lastC = t; tone("triangle", f(24 + tr + penta[run]), f(24 + tr + penta[run]), .11, .2); },
    star: () => [0, 4, 7, 12, 16].forEach((n, i) => tone("triangle", f(24 + tr + n), f(24 + tr + n), .22, .22, ac.currentTime + i * .055)),
    boil: () => { hiss(500, 5000, .6, .25, .7); tone("sawtooth", 220, 880, .4, .08); },
    hurt: () => { tone("sawtooth", 320, 90, .22, .24); hiss(1200, 300, .16, .3); },
    crack: () => hiss(3200, 1500, .05, .12, 2),
    fall: () => tone("triangle", 620, 85, .46, .3),
    turn: () => tone("sine", 500, 750, .1, .16),
    back: () => tone("sine", 380, 570, .12, .16),
    cold: () => [0, -2, -5, -9].forEach((n, i) => tone("triangle", f(12 + tr + n), f(12 + tr + n), .35, .25, ac.currentTime + i * .17)),
    done: () => [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => { tone("square", f(12 + tr + n), f(12 + tr + n), .2, .1, ac.currentTime + i * .09); tone("triangle", f(24 + tr + n), f(24 + tr + n), .3, .2, ac.currentTime + i * .09); }),
    tick: () => tone("triangle", 700, 900, .05, .15),
  };
  const roots = [0, -4, 3, -2, 0, -4, -2, -5], minor = [1, 0, 0, 0, 1, 0, 0, 0];
  const bass = [0, 12, 0, 7, 0, 12, 7, 12];
  const lead = "0.3.5.7. 8.7.5.3. 7.7.a.c. a.7.5.2. 0.0.3.57 8.a.8.7. a.9.7.5. 4.4.7.b.".split(" ").map(b => [...b].map(ch => ch === "." ? null : parseInt(ch, 36)));
  function tick() {
    if (!ac || !playing || ac.state !== "running") return;
    if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .16) {
      const s = step % 16, bar = (step >> 4) % 8, r = roots[bar] + tr, t = next, s16 = 60 / bpm / 4;
      if (s % 2 === 0) tone("sawtooth", f(r - 12 + bass[s / 2]), f(r - 12 + bass[s / 2]), s16 * 1.7, .2, t, mus);
      if (s % 4 === 2) for (const n of [0, minor[bar] ? 3 : 4, 7]) tone("square", f(r + 12 + n), f(r + 12 + n), .07, .055, t, mus);
      if (s === 0 || s === 8 || (s === 6 && pace > .3) || (s === 11 && pace > .7)) tone("sine", 150, 42, .13, .75, t, mus);
      if (s === 4 || s === 12) { hiss(1900, 1100, .12, .45, .6, t, mus); tone("triangle", 220, 130, .07, .2, t, mus); }
      if (s % 2 === 0 || pace > .5) hiss(8000, 7000, .03, s % 4 === 2 ? .2 : .1, 1, t, mus, "highpass");
      if (step >= 64 || pace > .4) { const m = s % 2 === 0 ? lead[bar][s / 2] : null; if (m !== null) tone("triangle", f(24 + tr + m), f(24 + tr + m), .17, .13 + pace * .09, t, mus); }
      if (pace > .75) { const a = [0, 7, 12, minor[bar] ? 15 : 16][s % 4]; tone("square", f(r + 24 + a), f(r + 24 + a), .05, .03, t, mus); }
      step++; next += s16;
    }
  }
  return {
    wake,
    fx(n) { if (ac && on && ac.state === "running" && FX[n]) FX[n](); },
    music(go, level = 0) { playing = go; if (go) { step = 0; tr = [0, 2, -3, 4, 3, -2, 1, -4, 5][level % 9]; bpm = 156 + (level % 9) * 3; if (ac) next = ac.currentTime + .08; if (!timer) timer = setInterval(tick, 45); } else if (timer) { clearInterval(timer); timer = 0; } },
    pace(p) { pace = p; },
    set on(v) { on = v; if (out) out.gain.value = v ? .55 : 0; }, get on() { return on; },
    sleep() { if (ac && ac.state === "running") ac.suspend().catch(() => {}); },
  };
})();

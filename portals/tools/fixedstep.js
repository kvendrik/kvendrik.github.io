// Page init script (tools/cg.js INIT=tools/fixedstep.js): lets a harness run the game one exact 1/60 s frame at a time.
// Until window.__fixed.start() everything runs as usual; after it, performance.now() stands still and the page's
// requestAnimationFrame callbacks wait until window.__fixed.step() runs them, the clock moved on by 1000/60 ms.
// QA (pass 1): __fixed.start({ timers: true, css: true }) also puts the page's setTimeout/setInterval on the same clock
// (the story's beats, the hints and the Q hold are timers: on the real clock they fired seconds of game time early in a
// 1-2 s-a-frame capture) and steps the page's CSS transitions/animations with it (the bars, the hint's fade, the black
// lifting). Without options it behaves exactly as before. step(ms) steps by another amount (the game clamps dt at 1/20).
(() => {
  const realNow = performance.now.bind(performance);
  const realRaf = window.requestAnimationFrame.bind(window);
  const realST = window.setTimeout.bind(window), realCT = window.clearTimeout.bind(window);
  const realSI = window.setInterval.bind(window), realCI = window.clearInterval.bind(window);
  const S = (window.__fixed = { on: false, t: 0, q: [], id: 1e6, frames: 0, vt: false, css: false, timers: new Map(), tid: 5e6, anims: new Map(), t0: 0 });
  S.realSetTimeout = realST;
  performance.now = () => (S.on ? S.t : realNow());
  window.requestAnimationFrame = (cb) => {
    if (!S.on) return realRaf(cb);
    S.q.push(cb);
    return S.id++;
  };
  const virt = (cb, d, args, every) => {
    const id = S.tid++;
    S.timers.set(id, { at: S.t + Math.max(0, +d || 0), cb, args, every });
    return id;
  };
  window.setTimeout = (cb, d, ...args) => (S.on && S.vt && typeof cb === 'function' ? virt(cb, d, args, 0) : realST(cb, d, ...args));
  window.setInterval = (cb, d, ...args) => (S.on && S.vt && typeof cb === 'function' ? virt(cb, d, args, Math.max(1, +d || 0)) : realSI(cb, d, ...args));
  window.clearTimeout = (id) => (S.timers.delete(id) ? undefined : realCT(id));
  window.clearInterval = (id) => (S.timers.delete(id) ? undefined : realCI(id));
  const runTimers = () => {
    for (let guard = 0; guard < 1000; guard++) {
      let best = null, bestId = 0;
      for (const [id, x] of S.timers) if (x.at <= S.t && (!best || x.at < best.at)) { best = x; bestId = id; }
      if (!best) return;
      if (best.every) best.at += best.every; else S.timers.delete(bestId);
      try { best.cb(...best.args); } catch (e) { console.error('fixedstep timer', e && e.message); }
    }
  };
  const stepCss = () => {
    for (const a of document.getAnimations()) {
      let x = S.anims.get(a);
      if (!x) { x = { born: S.t }; S.anims.set(a, x); try { a.pause(); } catch (e) { /* */ } }
      try { a.currentTime = S.t - x.born; } catch (e) { /* */ }
    }
  };
  S.start = (opts = {}) => {
    S.t = realNow();
    S.t0 = S.t;
    S.vt = !!opts.timers;
    S.css = !!opts.css;
    S.on = true;
  };
  S.step = (ms = 1000 / 60) => {
    S.t += ms;
    if (S.vt) runTimers();
    if (S.css) stepCss();
    const q = S.q;
    S.q = [];
    for (const cb of q) {
      try {
        cb(S.t);
      } catch (e) {
        console.error('fixedstep callback', e && e.message);
      }
    }
    if (S.css) stepCss();
    S.frames++;
    return q.length;
  };
  S.stop = () => {
    S.on = false;
    const q = S.q;
    S.q = [];
    for (const cb of q) realRaf(cb);
    for (const [, x] of S.timers) (x.every ? realSI : realST)(x.cb, Math.max(0, x.at - S.t), ...x.args);
    S.timers.clear();
    for (const [a] of S.anims) { try { a.play(); } catch (e) { /* */ } }
    S.anims.clear();
  };
})();

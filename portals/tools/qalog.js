// Page init script for the QA playthrough (tools/qaplay.js), after tools/fixedstep.js: logs what the page does, stamped
// with the fixed-step frame and clock (or the real clock before __fixed.start), so sounds and events can be checked
// against the frames:
//   buf   an AudioBufferSourceNode started: its recording (the URL it was fetched from) or 'noise:<s>' for a made one,
//         and `delay`, how far ahead of now it was scheduled (so its sounding time is t + delay*1000)
//   osc   oscillators started this frame (counted; the synthesised sounds: portal, hint glint, footsteps' weight)
//   media an <audio> element played (the room beds)
//   ev    a window event the game sends (portal:*, intro:done...)
//   warn/error  console warnings and errors
// window.__qa.snap() returns one frame's state (story, hands, portals, hint, bars, door).
(() => {
  const Q = (window.__qa = { ev: [], urls: new WeakMap(), bylen: new Map(), osc: 0 });
  const now = () => {
    const F = window.__fixed;
    return F && F.on ? { f: F.frames, t: +(F.t - F.t0).toFixed(1) } : { f: -1, t: +performance.now().toFixed(1) };
  };
  const push = (type, o) => Q.ev.push({ ...now(), type, ...o });
  // a buffer's length and a few of its bytes: the same for a copy (two voice files have the same length)
  const sig = (b) => { try { const u = new Uint8Array(b), n = u.length; return [n, u[Math.min(n - 1, 300)], u[n >> 1], u[n >> 2], u[Math.max(0, n - 50)]].join(':'); } catch (e) { return ''; } };
  const ab = Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer = function () {
    const url = this.url;
    return ab.call(this).then((b) => { Q.urls.set(b, url); Q.bylen.set(sig(b), url); return b; }); // (by length too: the game decodes a copy, b.slice(0))
  };
  const dec = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = function (b, ...r) {
    const url = Q.urls.get(b) || (b && Q.bylen.get(sig(b)));
    const p = dec.call(this, b, ...r);
    return p && p.then ? p.then((buf) => { if (buf && url) buf.__url = url.replace(/^https?:\/\/[^/]+\//, '').replace(/\?.*$/, ''); return buf; }) : p;
  };
  const bst = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (when = 0, off, dur) {
    try {
      const c = this.context, b = this.buffer;
      push('buf', { url: b ? b.__url || 'noise:' + b.duration.toFixed(2) : '?', delay: +Math.max(0, when - c.currentTime).toFixed(3), off, dur, loop: this.loop || undefined });
    } catch (e) { /* */ }
    return bst.call(this, when, off, dur);
  };
  const ost = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (when = 0) {
    try { Q.osc++; const last = Q.ev[Q.ev.length - 1], n = now(); if (last && last.type === 'osc' && last.f === n.f && Math.abs((when - this.context.currentTime) - last.delay) < 0.02) last.n++; else push('osc', { n: 1, delay: +Math.max(0, when - this.context.currentTime).toFixed(3), hz: Math.round(this.frequency.value) }); } catch (e) { /* */ }
    return ost.call(this, when);
  };
  const mplay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    try { push('media', { url: (this.currentSrc || this.src || '').replace(/^https?:\/\/[^/]+\//, '') }); } catch (e) { /* */ }
    return mplay.call(this);
  };
  const disp = window.dispatchEvent.bind(window);
  window.dispatchEvent = (e) => {
    try { if (e && e.type && /[:]/.test(e.type)) push('ev', { name: e.type, detail: e.detail || undefined }); } catch (x) { /* */ }
    return disp(e);
  };
  for (const k of ['warn', 'error', 'info', 'log']) {
    const o = console[k].bind(console);
    console[k] = (...a) => { try { push(k, { msg: a.map((x) => (x && x.message) || String(x)).join(' ').slice(0, 300) }); } catch (e) { /* */ } return o(...a); };
  }
  // uncaught errors, with their stacks (cg.js prints only the message)
  window.addEventListener('error', (e) => push('pageerror', { msg: String(e.message).slice(0, 300), stack: String((e.error && e.error.stack) || '').slice(0, 800) }));
  window.addEventListener('unhandledrejection', (e) => push('pageerror', { msg: 'unhandled rejection: ' + String(e.reason && (e.reason.message || e.reason)).slice(0, 300), stack: String((e.reason && e.reason.stack) || '').slice(0, 800) }));
  const r3 = (v) => (v ? v.toArray().map((x) => +x.toFixed(3)) : null);
  Q.snap = () => {
    const P = window.__portalState, s = P && P.state, H = window.__handsCtl, h = H && H.hands;
    const seq = h && h.seqTime ? h.seqTime() : null;
    const hint = document.getElementById('hint'), bars = document.getElementById('bars'), load = document.getElementById('load');
    const D = window.__doorLoop;
    return {
      ...now(),
      intro: window.__intro ? [window.__intro.phase, +window.__intro.t.toFixed(3)] : null,
      story: window.__story && window.__story.phase,
      feet: s ? r3(s.feet) : null,
      vel: s ? r3(s.vel) : null,
      yaw: s ? +s.yaw.toFixed(4) : null,
      pitch: s ? +s.pitch.toFixed(4) : null,
      cpo: H ? +H.pitchOffset.toFixed(4) : null,
      crouch: P && P.feel ? +(P.feel.crouch || 0).toFixed(3) : null,
      hands: seq ? [seq.name, +seq.t.toFixed(3)] : null,
      busy: H ? H.busy : null,
      marv: H ? H.marveling : null,
      portals: P ? P.portals.slice(0, 4).map((p) => [p.state, +p.scale.toFixed(3), +p.size.toFixed(2), p.pos.toArray().map((x) => +x.toFixed(2))]) : null,
      hint: hint ? [hint.classList.contains('on'), hint.textContent, +getComputedStyle(hint).opacity] : null,
      bars: bars ? bars.classList.contains('on') : null,
      load: load ? load.className : null,
      door: D ? [D.phase, +D.t.toFixed(2), +D.open.toFixed(3), D.said, D.loops] : null,
      views: window.__portalViews,
      canvas: (() => { const c = document.querySelector('#root canvas'); return c ? [c.width, c.height] : null; })(),
      lock: document.pointerLockElement ? document.pointerLockElement.tagName : null,
    };
  };
})();

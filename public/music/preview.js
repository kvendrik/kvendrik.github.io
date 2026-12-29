// Original, twelve-second test clips. Album playback stays on Spotify.
export function setupPreview(nodes, currentIndex) {
  const toggle = document.getElementById('sound');
  const message = document.getElementById('demoNotice');
  const progress = toggle.querySelector('circle');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return;
  toggle.hidden = message.hidden = false;
  const buffers = new Map(), turns = new Map();
  let context, enabled = false, token = 0, index = -1, offset = 0, active;
  function reflect(note = 'Original demo audio · 12 sec') {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.title = enabled ? 'Mute demo audio' : 'Play demo audio';
    message.textContent = note;
  }
  function clip(i) {
    // Retain three decoded clips so a long browse stays light on mobile.
    if (buffers.has(i)) {
      const job = buffers.get(i);
      buffers.delete(i);
      buffers.set(i, job);
    } else {
      const job = fetch('./demo/groove-' + i + '.mp3').then(response => {
        if (!response.ok) throw Error('Audio unavailable');
        return response.arrayBuffer();
      }).then(data => context.decodeAudioData(data));
      buffers.set(i, job);
      if (buffers.size > 3) buffers.delete(buffers.keys().next().value);
      job.catch(() => { if (buffers.get(i) === job) buffers.delete(i); });
    }
    return buffers.get(i);
  }
  function rotate(i) {
    if (motion.matches) return;
    if (!turns.has(i)) {
      const spin = nodes[i].print.animate({rotate:['0deg','360deg']}, {duration:12000,iterations:Infinity});
      turns.set(i, spin);
    }
    turns.get(i).play();
  }
  function pause() {
    ++token;
    if (!active) return;
    const {source,gain,start,ring} = active;
    active = null;
    const now = context.currentTime;
    offset += Math.max(0, now - start);
    source.onended = null;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, .016);
    source.stop(now + .08);
    turns.get(index)?.pause();
    ring?.cancel();
  }
  function stop(note) {
    pause();
    enabled = false;
    offset = 0;
    reflect(note);
  }
  async function play() {
    const i = currentIndex();
    if (!enabled || (active && index === i)) return;
    pause();
    if (i !== index) offset = 0;
    index = i;
    const request = token;
    const loading = setTimeout(() => {
      if (token === request && !active) reflect('Loading demo audio…');
    }, 250);
    try {
      context ??= new AudioEngine();
      const [,buffer] = await Promise.all([context.resume(), clip(i)]);
      if (request !== token || document.hidden) return;
      if (context.state !== 'running') return stop('Tap to resume demo audio');
      if (offset > buffer.duration - .25) offset = 0;
      const source = context.createBufferSource(), gain = context.createGain();
      const start = context.currentTime;
      source.buffer = buffer;
      source.connect(gain).connect(context.destination);
      gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(.72,start+.12);
      source.onended = () => { if (request === token) stop(); };
      source.start(start,offset);
      const ring = !motion.matches && progress.animate(
        { strokeDashoffset: [1 - offset/buffer.duration,0] },
        { duration:(buffer.duration-offset)*1000,fill:'forwards' }
      );
      active = {source,gain,start,ring:ring || null};
      rotate(i);
      reflect();
    } catch {
      if (request === token) stop('Couldn’t play demo audio · Tap to retry');
    } finally {
      clearTimeout(loading);
    }
  }
  toggle.addEventListener('click', () => {
    if (enabled) return stop();
    enabled = true;
    reflect();
    play();
  });
  document.getElementById('listen').addEventListener('click', () => stop());
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', () => stop());
  motion.addEventListener('change', () => {
    if (!active) return;
    if (motion.matches) {
      turns.get(index)?.pause();
      active.ring?.cancel();
    } else rotate(index);
  });
  reflect();
  return {scrub:pause,settled:play};
}

// Original twelve-second instrumentals. The album links open Spotify.
export function setupPreview(nodes, currentIndex) {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return;
  const toggle = document.getElementById('sound');
  const message = document.getElementById('demoNotice');
  const progress = toggle.querySelector('circle');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const buffers = new Map(), turns = new Map();
  let context, enabled = false, token = 0, index = -1, offset = 0, active;
  let finished = false, pending, warming, loading;

  function reflect(note = 'Original demo audio · 12 sec') {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.classList.toggle('playing', !!active);
    toggle.title = enabled ? 'Mute demo audio' : 'Play demo audio';
    if (message.textContent !== note) message.textContent = note;
  }

  // Bind clips to releases, not shelf positions. Share in-flight requests
  // on a reversal and keep at most three decoded buffers in memory.
  function clip(i, priority = 'auto') {
    const url = nodes[i].demo;
    if (!url) return Promise.reject(Error('No demo'));
    const cached = buffers.get(url);
    if (cached) {
      buffers.delete(url);
      buffers.set(url, cached);
      return cached.job;
    }
    const controller = new AbortController();
    const job = fetch(url, {priority,signal:controller.signal}).then(response => {
      if (!response.ok) throw Error('Audio unavailable');
      return response.arrayBuffer();
    }).then(data => context.decodeAudioData(data));
    buffers.set(url, {job, controller});
    if (buffers.size > 3) {
      const oldest = buffers.keys().next().value;
      buffers.get(oldest).controller.abort();
      buffers.delete(oldest);
    }
    job.catch(() => { if (buffers.get(url)?.job === job) buffers.delete(url); });
    return job;
  }

  function warmNeighbors(i) {
    if (navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType)) return;
    for (const step of [-1, 1]) {
      clip((i + step + nodes.length) % nodes.length, 'low').catch(() => {});
    }
  }

  function animate() {
    if (!active) return;
    active.ring?.cancel();
    if (motion.matches) {
      turns.get(index)?.pause();
      return;
    }
    if (!turns.has(index)) {
      turns.set(index, nodes[index].print.animate(
        {rotate:['0deg','360deg']}, {duration:12000,iterations:Infinity}
      ));
    }
    turns.get(index).play();
    const duration = active.source.buffer.duration;
    const remaining = Math.max(0, duration - offset - (context.currentTime - active.start));
    active.ring = progress.animate(
      {strokeDashoffset:[remaining / duration,0]}, {duration:remaining * 1000,fill:'forwards'}
    );
  }

  // Invalidate a pending load before a new selection can start. Keep the
  // playhead until a different album actually snaps into place.
  function pause() {
    ++token;
    clearTimeout(pending);
    clearTimeout(warming);
    clearTimeout(loading);
    if (!active) return;
    const {source,gain,start,ring} = active;
    active = null;
    const now = context.currentTime;
    offset += Math.max(0, now - start);
    source.onended = null;
    const level = gain.gain.value;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(level, now);
    gain.gain.linearRampToValueAtTime(0, now + .045);
    source.stop(now + .045);
    turns.get(index)?.pause();
    ring?.cancel();
    toggle.classList.remove('playing');
  }

  function stop(note) {
    pause();
    enabled = finished = false;
    offset = 0;
    reflect(note);
  }

  async function play(i, request) {
    loading = setTimeout(() => reflect('Loading demo audio…'), 250);
    try {
      context ??= new AudioEngine();
      const [,buffer] = await Promise.all([context.resume(), clip(i)]);
      if (request !== token || document.hidden || currentIndex() !== i) return;
      if (context.state !== 'running') return stop('Tap to resume demo audio');
      if (offset >= buffer.duration) offset = 0;
      const source = context.createBufferSource(), gain = context.createGain();
      const start = context.currentTime;
      source.buffer = buffer;
      source.connect(gain).connect(context.destination);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(.72, start + .09);
      source.onended = () => {
        if (request !== token) return;
        // Sound stays enabled for the next album. Never loop or replay
        // a completed clip on a tap or an abandoned swipe.
        finished = true;
        turns.get(i)?.pause();
        active.ring?.cancel();
        active = null;
        reflect('Demo finished · Sound on');
      };
      source.start(start,offset);
      active = {source,gain,start};
      reflect();
      animate();
      warming = setTimeout(() => warmNeighbors(i), 350);
    } catch {
      if (request === token) stop('Demo unavailable · Tap to retry');
    } finally {
      if (request === token) clearTimeout(loading);
    }
  }

  function settled(instant = false) {
    const i = currentIndex();
    if (!enabled) {
      if (i !== index) reflect();
      return;
    }
    if (index === i && (active || finished)) return;
    pause();
    if (i !== index) {
      offset = 0;
      finished = false;
      index = i;
    }
    reflect();
    const request = token;
    // Rapid arrow presses skip the shelf spring. Let those selections
    // settle briefly to avoid playing fragments of the passing records.
    if (instant) pending = setTimeout(() => play(i, request), 85);
    else play(i, request);
  }

  toggle.addEventListener('click', () => {
    if (enabled) return stop();
    enabled = true;
    settled();
  });
  document.getElementById('listen').addEventListener('click', () => stop());
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', () => stop());
  motion.addEventListener('change', animate);
  reflect();
  toggle.hidden = message.hidden = false;
  return {scrub:pause,settled};
}

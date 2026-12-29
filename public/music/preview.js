// Original twelve-second instrumentals. The album links open Spotify.
export function setupPreview(nodes, currentIndex) {
  const toggle = document.getElementById('sound');
  const message = document.getElementById('demoNotice');
  const progress = toggle.querySelector('circle');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  // Use one native media player for the entire visit. Safari can route Web
  // Audio through the ringer, and grants playback permission per element.
  const player = new Audio();
  player.preload = 'none';
  player.setAttribute('playsinline', '');
  const turns = new Map(), warmed = new Set();
  let index = -1, enabled = false, finished = false, playing = false;
  let token = 0, pending, warming, loading, watchdog, ring, fade;
  const retry = 'Demo unavailable · Tap to retry';

  function reflect(note = 'Original demo audio · 12 sec') {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.classList.toggle('playing', playing);
    toggle.title = enabled ? 'Mute demo audio' : 'Play demo audio';
    if (message.textContent !== note) message.textContent = note;
  }

  function warmNeighbors() {
    if (navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType)) return;
    for (const step of [-1, 1]) {
      const url = nodes[(index + step + nodes.length) % nodes.length].demo;
      if (!url || warmed.has(url)) continue;
      warmed.add(url);
      // Let the browser cache the MP3 without creating another player.
      fetch(url, {priority:'low'}).then(response => {
        if (!response.ok) throw Error();
        return response.arrayBuffer();
      }).catch(() => warmed.delete(url));
    }
  }

  function animate() {
    ring?.cancel();
    if (!playing || motion.matches) {
      turns.get(index)?.pause();
      return;
    }
    if (!turns.has(index)) {
      turns.set(index, nodes[index].print.animate(
        {rotate:['0deg','360deg']}, {duration:12000,iterations:Infinity}
      ));
    }
    turns.get(index).play();
    const duration = Number.isFinite(player.duration) ? player.duration : 12;
    const remaining = Math.max(0, duration - player.currentTime);
    ring = progress.animate(
      {strokeDashoffset:[remaining / duration,0]}, {duration:remaining * 1000,fill:'forwards'}
    );
  }

  function cancelTimers() {
    clearTimeout(pending);
    clearTimeout(warming);
    clearTimeout(loading);
    clearTimeout(watchdog);
    clearTimeout(fade);
  }

  // On iPhone the hardware controls volume. On browsers with writable
  // volume, soften the cut when the user starts dragging mid-phrase.
  function scrub(soft = true) {
    ++token;
    cancelTimers();
    const shouldFade = soft && playing && !player.paused;
    playing = false;
    animate();
    toggle.classList.remove('playing');
    if (!shouldFade) return player.pause();
    const start = performance.now();
    function quiet() {
      const level = Math.max(0, 1 - (performance.now() - start) / 45);
      try { player.volume = level; } catch { return player.pause(); }
      if (!level || player.volume === 1) player.pause();
      else fade = setTimeout(quiet, 10);
    }
    fade = setTimeout(quiet, 10);
  }

  function stop(note) {
    scrub(false);
    enabled = finished = false;
    index = -1;
    reflect(note);
  }

  // A resolved play() alone doesn't guarantee that the media clock moves.
  // Wait for real progress before spinning the disc or starting the ring.
  function monitor(request, previous) {
    if (request !== token) return;
    const time = player.currentTime;
    if (!player.paused && !player.ended && time > previous) {
      clearTimeout(loading);
      clearTimeout(watchdog);
      if (!playing) {
        playing = true;
        reflect();
        animate();
        warming = setTimeout(warmNeighbors, 350);
      }
    } else if (player.ended) {
      cancelTimers();
      playing = false;
      finished = true;
      animate();
      reflect('Demo finished · Sound on');
      return;
    } else if (player.error) {
      return stop(retry);
    } else if (playing) {
      playing = false;
      animate();
      reflect('Loading demo audio…');
      watchdog = setTimeout(() => stop('Tap to resume demo audio'), 8000);
    }
    pending = setTimeout(() => monitor(request, time), playing ? 250 : 80);
  }

  function play(i, request) {
    if (request !== token || document.hidden || currentIndex() !== i) return;
    const src = nodes[i].demo;
    if (!src) return stop(retry);
    try {
      if (index !== i || player.error) {
        index = i;
        player.src = src;
      }
      player.muted = false;
      if (player.volume !== 1) player.volume = 1;
      const start = player.currentTime;
      // Keep this synchronous with the first tap, before any fetch or await.
      const result = player.play();
      loading = setTimeout(() => reflect('Loading demo audio…'), 300);
      watchdog = setTimeout(() => stop('Tap to retry demo audio'), 10000);
      pending = setTimeout(() => monitor(request, start), 80);
      result?.catch(error => {
        if (request === token) stop(error.name === 'NotAllowedError' ? 'Tap to resume demo audio' : retry);
      });
    } catch {
      stop(retry);
    }
  }

  function settled(instant = false) {
    const i = currentIndex();
    if (!enabled) return reflect();
    if (index === i && (playing || finished)) return;
    scrub(false);
    finished = false;
    reflect();
    const request = token;
    // Rapid keyboard navigation skips the spring. Ignore passing records.
    if (instant) pending = setTimeout(() => play(i, request), 85);
    else play(i, request);
  }

  toggle.addEventListener('click', () => {
    if (enabled) return stop();
    // Request media playback only after explicit opt-in.
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch { /* Older browsers use their native media routing. */ }
    enabled = true;
    settled();
  });
  document.getElementById('listen').addEventListener('click', () => stop());
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', () => stop());
  motion.addEventListener('change', animate);
  reflect();
  toggle.hidden = message.hidden = false;
  return {scrub,settled};
}

const AudioEngine = window.AudioContext || window.webkitAudioContext;
const sample = fetch('gong.mp3').then(response => {
  if (!response.ok) throw new Error('Missing gong');
  return response.arrayBuffer();
}).catch(() => null);

// A rounded impact, a lighter contact and a soft rebound. These short,
// zero-mean pulses give the wheel texture without a sustained pitch.
function impact(x) {
  return (1-x*x)*Math.exp(-.5*x*x);
}
function tickBuffer(context, weight) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1,Math.ceil(rate*.008),rate);
  const samples = buffer.getChannelData(0);
  const width = .00026 + weight*.00008;
  const level = .051 + weight*.011;
  for (let i=0; i<samples.length; ++i) {
    const t = i/rate - .0024;
    samples[i] = level * (impact(t/width)
      + .36*impact((t+.00077)/.000093)
      - .22*impact((t-.0023)/(width*.73)));
  }
  return buffer;
}

export function createAudio(problem) {
  let context, buffer, decoding, next, playback, preview;
  let lastTick = -100;
  const ticks = new Map();
  const intervals = new Set();
  function unlock() {
    try {
      if (!context && AudioEngine) {
        context = new AudioEngine();
        decoding = sample.then(bytes => bytes && context.decodeAudioData(bytes))
          .then(decoded => buffer = decoded).catch(() => null);
        const source = context.createBufferSource();
        source.buffer = context.createBuffer(1,1,context.sampleRate);
        source.connect(context.destination);
        source.start();
      }
      if (context && context.state !== 'running') context.resume().catch(() => {});
    } catch { /* The HTML media player can also play the gong. */ }
  }
  function tap(major, vibrate, sound, wholeMinute = false) {
    const now = performance.now();
    const weight = major ? 2 : wholeMinute ? 1 : 0;
    const audible = sound && context?.state === 'running';
    const tactile = vibrate && typeof navigator.vibrate === 'function';
    // Share one gate so a skipped tick never leaves an orphaned buzz.
    // Let the heavier stops come through a little sooner during a flick.
    if (!(audible || tactile) || now-lastTick < 56-weight*10) return;
    lastTick = now;
    if (tactile) {
      try { navigator.vibrate(6+weight*3) } catch {}
    }
    if (!audible) return;
    if (!ticks.has(weight)) ticks.set(weight,tickBuffer(context,weight));
    const source = context.createBufferSource();
    source.buffer = ticks.get(weight);
    source.connect(context.destination);
    source.start();
  }
  function stop(job) {
    if (!job || job.cancelled || job.ended) return;
    job.cancelled = true;
    clearTimeout(job.timeout);
    if (job.media) {
      job.media.onended = job.media.onerror = null;
      job.media.pause();
    }
    if (job.source) {
      const t = context.currentTime;
      if (job.begin >= t) return job.source.stop(t);
      job.level.gain.setTargetAtTime(0,t,.024);
      job.source.stop(t+.13);
    }
  }
  function usePlayer(job) {
    if (job.cancelled) return;
    function finish(failed) {
      if (job.cancelled || job.ended) return;
      job.ended = true;
      job.end();
      if (failed) problem();
    }
    try {
      const player = job.media = new Audio('gong.mp3');
      player.onended = () => finish(false);
      player.onerror = () => finish(true);
      player.play().catch(player.onerror);
    } catch { finish(true) }
  }
  function play(job, when) {
    const node = job.source = context.createBufferSource();
    const level = job.level = context.createGain();
    node.buffer = buffer;
    node.connect(level).connect(context.destination);
    node.onended = () => { if (!job.cancelled) job.end() };
    job.begin = when;
    node.start(when);
  }
  function clearIntervals() {
    for (const job of intervals) stop(job);
    intervals.clear();
  }
  function unschedule() {
    clearIntervals();
    stop(next);
    next = null;
  }
  // The closing gong has its own job. All earlier cues share the same
  // decoded sample and audio clock, independent of UI timer throttling.
  function schedule(remainingMs, intervalMs = 0, elapsedMs = 0) {
    unschedule();
    unlock();
    if (remainingMs <= 0) return;
    const deadline = Date.now() + remainingMs;
    const total = elapsedMs + remainingMs;
    const job = next = {intervalMs, total, end: () => { job.ended = true }};
    Promise.resolve(decoding).then(() => {
      if (job !== next || job.cancelled) return;
      const left = deadline - Date.now();
      if (left <= 0) return;
      const elapsed = total - left;
      const clock = context?.currentTime;
      if (buffer) play(job, clock + left/1000);
      if (!Number.isSafeInteger(intervalMs) || intervalMs < 30000 || intervalMs % 30000) return;
      for (let delay = intervalMs - elapsed % intervalMs; delay < left; delay += intervalMs) {
        const cue = {end: () => intervals.delete(cue)};
        intervals.add(cue);
        if (buffer) play(cue, clock + delay/1000);
        else {
          // A browser with only HTML audio needs a foreground callback.
          // If it wakes late, discard stale cues rather than replaying them.
          const due = deadline - left + delay;
          cue.timeout = setTimeout(() => {
            if (job !== next || Date.now() - due > 1000) return cue.end();
            usePlayer(cue);
          }, delay);
        }
      }
    });
  }
  function sync(remainingMs, intervalMs = 0, elapsedMs = 0) {
    unlock();
    // Keep an on-time interval ringing through a visibility change.
    if (next?.source && next.intervalMs === intervalMs && next.total === elapsedMs + remainingMs &&
        Math.abs(next.begin - context.currentTime - remainingMs/1000) < .25) return;
    schedule(remainingMs, intervalMs, elapsedMs);
  }
  function ring() {
    clearIntervals();
    const scheduled = next;
    next = null;
    if (scheduled?.ended) return;
    if (scheduled?.source && scheduled.begin <= context.currentTime+.12) {
      playback = scheduled;
      unlock();
      return;
    }
    stop(scheduled);
    const job = playback = {end: () => { job.ended = true }};
    if (buffer && context.state === 'running') play(job, context.currentTime);
    else usePlayer(job);
  }
  function previewGong(done) {
    stop(preview);
    stop(playback);
    playback = null;
    unlock();
    const job = preview = {end:() => {
      if (preview !== job) return;
      preview = null;
      done();
    }};
    if (buffer && context?.state === 'running') play(job, context.currentTime);
    else usePlayer(job);
  }
  return {
    tap, unlock, schedule, sync, unschedule, ring, previewGong,
    stopPreview() { stop(preview); preview = null },
    silence() { unschedule(); if (!playback?.ended) stop(playback); playback = null }
  };
}

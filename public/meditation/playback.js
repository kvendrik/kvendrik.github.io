import { makeTrack } from './track.js';

// The system media player owns the full session, including interval gongs.
// It doesn't need a JavaScript callback to run while the phone sleeps.
export async function loadTemplate(player) {
  if (!player.canPlayType('audio/mp4; codecs="mp4a.40.2"')) return null;
  try {
    const response = await fetch('gong.m4a', {signal: AbortSignal.timeout(6000)});
    return response.ok ? await response.arrayBuffer() : null;
  } catch { return null }
}

function audioMode(value) {
  try {
    if (navigator.audioSession) navigator.audioSession.type = value;
  } catch {}
}

export function sessionPlayer(player, data, fallback, warning) {
  let track = null, pending = null, template;
  // Drawing and input stay responsive on a cold load. A tap before the
  // download finishes arms the fallback until the track can take over.
  Promise.resolve(data).then(bytes => {
    template = bytes;
    if (!pending) return;
    const {deadline, intervalMs, total} = pending;
    const remaining = deadline - Date.now();
    pending = null;
    if (remaining > 0) schedule(remaining, intervalMs, total - remaining);
  });
  const session = navigator.mediaSession;
  function detach() {
    if (!track) return;
    const url = track.url;
    track = null;
    player.onended = player.onerror = player.onplaying = null;
    player.pause();
    player.removeAttribute('src');
    player.load();
    URL.revokeObjectURL(url);
    audioMode('auto');
    try { if (session) session.metadata = null } catch {}
  }
  function stop() {
    pending = null;
    if (!track?.due) detach();
    fallback.unschedule();
  }
  function schedule(remainingMs, intervalMs = 0, elapsedMs = 0) {
    if (remainingMs <= 0) return;
    detach();
    fallback.silence();
    const deadline = Date.now() + remainingMs;
    const total = elapsedMs + remainingMs;
    function useFallback() {
      detach();
      const left = deadline - Date.now();
      if (left > 0) {
        fallback.schedule(left, intervalMs, total - left);
        warning();
      }
      // The timer owns ring() at the deadline, even after a late failure.
    }
    if (template === undefined) {
      pending = {deadline, intervalMs, total};
      fallback.schedule(remainingMs, intervalMs, elapsedMs);
      return;
    }
    if (!template) return useFallback();
    try {
      const file = makeTrack(template, remainingMs, intervalMs, elapsedMs);
      const url = URL.createObjectURL(file);
      const job = track = {url, length:remainingMs / 1000, due:false};
      audioMode('playback');
      try {
        if (session && typeof MediaMetadata === 'function') {
          session.metadata = new MediaMetadata({ title:'Meditation', artwork:[
            {src:'icon.png', sizes:'512x512', type:'image/png'}
          ]});
        }
      } catch {}
      player.src = url;
      player.onended = () => {
        if (track !== job) return;
        // The JS deadline callback may still be waiting for foregrounding.
        job.finished = true;
        if (job.due) detach();
        else audioMode('auto');
      };
      player.onplaying = () => {
        if (track !== job || job.due) return;
        const expected = job.length - Math.max(0,deadline - Date.now())/1000;
        if (expected - player.currentTime > .18) player.currentTime = expected;
      };
      function failed() {
        if (track !== job) return;
        if (job.due) detach();
        else useFallback();
      }
      player.onerror = failed;
      player.play().catch(failed);
    } catch { useFallback() }
  }
  function ring() {
    pending = null;
    if (!track) return fallback.ring();
    if (track.finished || player.ended) {
      detach();
      return;
    }
    // If playback was suspended before reaching the gong, catch up once.
    // Never start a second gong over a playing or completed tail.
    if (player.currentTime >= track.length ||
        (!player.paused && track.length - player.currentTime < .45)) {
      track.due = true;
      if (player.paused) detach();
    } else {
      detach();
      fallback.ring();
    }
  }
  function sync(remainingMs, intervalMs = 0, elapsedMs = 0) {
    if (remainingMs <= 0) return;
    if (!track) {
      fallback.sync(remainingMs, intervalMs, elapsedMs);
      return;
    }
    if (track.due || track.finished || player.ended) return;
    const position = Math.max(0, track.length - remainingMs / 1000);
    if (player.readyState && Math.abs(player.currentTime - position) > .25) {
      player.currentTime = position;
    }
    // Reuse the failure handler that captured this track's original cadence.
    if (player.paused) player.play().catch(player.onerror);
  }
  return {
    ...fallback, schedule, sync, ring, unschedule:stop,
    previewGong(done) {
      if (track?.due) detach();
      audioMode('playback');
      fallback.previewGong(() => {
        if (!track) audioMode('auto');
        done();
      });
    },
    stopPreview() {
      fallback.stopPreview();
      if (!track) audioMode('auto');
    },
    silence() { pending = null; detach(); fallback.silence() }
  };
}

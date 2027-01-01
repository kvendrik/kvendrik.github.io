/* Each clip keeps its original file and a JPEG for drags, library covers and the
   moment before playback starts. Release temporary players as soon as the poster or export is done. */
export const isVideo = (f) => /^video\//i.test(f.type) ||
  ((!f.type || f.type === "application/octet-stream") && /\.(mp4|mov|m4v|webm|ogv|mkv|avi|3gp)$/i.test(f.name));

function player(v = document.createElement("video")) {
  v.defaultMuted = v.muted = v.playsInline = true;
  v.preload = "auto";
  v.disablePictureInPicture = true;
  v.setAttribute("aria-hidden", "true");
  return v;
}

export function release(v) {
  const url = v.src;
  v.pause();
  v.removeAttribute("src");
  v.load();
  if (v.parentNode === document.body) v.remove();
  URL.revokeObjectURL(url);
}

export function openClip(v, file, signal, poster = false) {
  player(v);
  // WebKit can report a decoded frame yet draw transparent pixels for detached
  // or offscreen videos. Keep the decoding surface in the viewport.
  v.style.cssText = "position:fixed;left:0;top:0;width:8px;height:8px;pointer-events:none;opacity:0";
  document.body.appendChild(v);
  v.loop = true;
  return new Promise((resolve, reject) => {
    const done = (error) => {
      clearTimeout(timer);
      v.onerror = v.onloadedmetadata = v.onloadeddata = v.onseeked = null;
      signal?.removeEventListener("abort", abort);
      if (error) reject(error); else resolve();
    };
    const abort = () => done(signal.reason);
    const timer = setTimeout(() => done(new Error("Video load timed out")), 15000);
    if (signal?.aborted) return abort();
    signal?.addEventListener("abort", abort, { once: true });
    v.onerror = () => done(v.error);
    v.onloadedmetadata = () => {
      if (!v.videoWidth || !v.videoHeight) return done(new Error("Missing video track"));
      // A small seek prompts mobile browsers to decode a poster without playing audio.
      if (poster && v.duration > 0) v.currentTime = Math.min(0.1, v.duration / 2);
    };
    v.onloadeddata = v.onseeked = () => { if (!v.seeking && v.readyState >= 2) done(); };
    v.src = URL.createObjectURL(file);
  });
}

export async function readVideo(file, shrink) {
  const v = document.createElement("video");
  try {
    await openClip(v, file, null, true);
    const small = await shrink(v, 960, 0.86);
    if (!small) throw new Error("Missing video frame");
    return { small, a: v.videoWidth / v.videoHeight, duration: v.duration };
  } finally { release(v); }
}

/* Playback is local to this view, outside the document's Undo history. Keep a
   manual pause through edits and a trip to the library. A blocked autoplay
   leaves a Play button so a single gesture can start the whole collage. */
export function playback(button, haptic, toast) {
  const clips = new Set();
  let paused = false;
  const visible = () => !document.hidden && !document.body.classList.contains("in-library") && document.getElementById("sheetBack").hidden;
  const needsPlay = () => paused || [...clips].some((v) => v.paused && !v.error);
  function label() {
    const action = needsPlay() ? "Play" : "Pause";
    button.classList.toggle("paused", action === "Play");
    button.title = action;
    button.setAttribute("aria-label", action + (clips.size === 1 ? " video" : " videos"));
  }
  function sync() {
    button.hidden = clips.size === 0;
    const play = visible() && !paused;
    for (const v of clips) {
      v.autoplay = play;
      if (!play) v.pause();
      else if (v.paused && !v.error) v.play().catch(label);
    }
    label();
  }
  button.addEventListener("click", () => { paused = !needsPlay(); haptic(); sync(); });
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pageshow", sync);

  function mount(el, p) {
    const v = player();
    v.loop = true;
    v.poster = p.url;
    v.src = URL.createObjectURL(p.blob);
    v.onplay = v.onpause = label;
    v.onerror = () => { label(); toast("This video can’t play here."); };
    el.appendChild(v);
    clips.add(v);
  }
  function unmount(v) {
    clips.delete(v);
    v.onerror = v.onplay = v.onpause = null;
    release(v);
    if (!clips.size) paused = false;
  }
  return { mount, unmount, sync, reset() { paused = false; } };
}

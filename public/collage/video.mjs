/* Each clip keeps its original file and a JPEG for drags, library covers and the
   moment before playback starts. Release temporary players as soon as the poster or export is done. */
const movieName = /\.(mp4|mov|m4v)$/i;
export const isVideo = (f) => /^video\//i.test(f.type) ||
  (movieName.test(f.name) && /^(?:application|audio)\/mp4$/i.test(f.type)) ||
  ((!f.type || f.type === "application/octet-stream") && /\.(mp4|mov|m4v|webm|ogv|mkv|avi|3gp)$/i.test(f.name));

// WebKit can fail to read or seek local blob URLs even for a supported codec.
// Use a private in-memory URL for short clips there. A tile and its export
// share one read. Keep large files streaming, and never cache data URLs in
// the collage, history or storage.
const webkit = "webkitSupportsFullscreen" in HTMLVideoElement.prototype || navigator.vendor?.startsWith("Apple");
const inline = new WeakMap();
const MiB = 1024 * 1024;
let activeBytes = 0;
function withType(file) {
  if (!movieName.test(file.name) || /^video\//i.test(file.type)) return file;
  return file.slice(0, file.size, /\.mov$/i.test(file.name) ? "video/quicktime" : "video/mp4");
}
function readURL(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

export function setSource(v, file, ready) {
  const blob = withType(file);
  const stream = () => {
    v._objectURL = URL.createObjectURL(blob);
    v.src = v._objectURL;
    ready?.();
  };
  if (!webkit || file.size > 16 * MiB) return stream();
  let entry = inline.get(file);
  if (!entry) {
    if (activeBytes + file.size > 32 * MiB) return stream();
    activeBytes += file.size;
    entry = { users: 0, url: readURL(blob).catch(() => null) };
    inline.set(file, entry);
  }
  entry.users++;
  v._inline = file;
  entry.url.then((url) => {
    if (v._inline !== file || inline.get(file) !== entry) return; // closed during the read
    if (!url) return stream();
    // Retry a blocked data URL, but never restart a clip mid-export.
    const retry = v._retry = new AbortController();
    v.addEventListener("loadedmetadata", () => retry.abort(), { signal: retry.signal });
    v.addEventListener("error", (event) => {
      retry.abort();
      event.stopImmediatePropagation();
      stream();
    }, { capture: true, signal: retry.signal });
    v.src = url;
    ready?.();
  });
}

function player(v = document.createElement("video")) {
  v.defaultMuted = v.muted = v.playsInline = true;
  v.preload = "auto";
  v.disablePictureInPicture = true;
  v.setAttribute("aria-hidden", "true");
  return v;
}

export function release(v) {
  v._retry?.abort();
  v._retry = null;
  if (v._inline) {
    const file = v._inline;
    v._inline = null;
    if (--inline.get(file).users === 0) {
      inline.delete(file);
      activeBytes -= file.size;
    }
  }
  v.pause();
  v.removeAttribute("src");
  v.load();
  if (v.parentNode === document.body) v.remove();
  if (v._objectURL) URL.revokeObjectURL(v._objectURL);
  v._objectURL = null;
}

export function openClip(v, file, signal, poster = false) {
  player(v);
  // WebKit can report a decoded frame yet draw transparent pixels for detached
  // or offscreen videos. Keep the decoding surface in the viewport.
  v.style.cssText = "position:fixed;left:0;top:0;width:8px;height:8px;pointer-events:none;opacity:0";
  document.body.appendChild(v);
  v.loop = true;
  return new Promise((resolve, reject) => {
    let prime, missing;
    const done = (error) => {
      clearTimeout(timer);
      clearTimeout(prime);
      clearTimeout(missing);
      v.onerror = v.onloadedmetadata = v.onloadeddata = v.onseeked = v.oncanplay = v.onresize = null;
      signal?.removeEventListener("abort", abort);
      if (error) reject(error); else resolve();
    };
    const abort = () => done(signal.reason);
    const timer = setTimeout(() => done(new Error("Video load timed out")), 15000);
    if (signal?.aborted) return abort();
    signal?.addEventListener("abort", abort, { once: true });
    v.onerror = () => done(v.error);
    v.onloadedmetadata = () => {
      // Dimensions can arrive a little after metadata on mobile.
      if (!v.videoWidth || !v.videoHeight) missing = setTimeout(() => {
        if (!v.videoWidth || !v.videoHeight) done(new Error("Missing video track"));
      }, 2000);
      // A small seek prompts mobile browsers to decode a poster without playing audio.
      if (poster && v.duration > 0) v.currentTime = Math.min(0.1, v.duration / 2);
    };
    v.onloadeddata = v.onseeked = v.oncanplay = v.onresize = () => {
      if (v.seeking || v.readyState < 2 || !v.videoWidth || !v.videoHeight) return;
      if (!v.paused) {
        v.pause();
        if (!poster && v.currentTime > 0) { v.currentTime = 0; return; }
      }
      done();
    };
    setSource(v, file, () => {
      // If preload stops at metadata, prompt one muted frame.
      clearTimeout(prime);
      prime = setTimeout(() => { if (v.readyState < 2) v.play().catch(() => {}); }, 800);
    });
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
      else if (v.hasAttribute("src") && v.paused && !v.error) v.play().catch(label);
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
    setSource(v, p.blob, () => { if (clips.has(v)) sync(); });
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

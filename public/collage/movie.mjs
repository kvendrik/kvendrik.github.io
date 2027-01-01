/* A silent movie, starting at zero. Frame timestamps, not the speed of the
   device, determine playback speed. Seek all tiles together before each frame.
   The recorder fallback is for browsers without an H.264 VideoEncoder. */
import { openClip, release } from "./video.mjs?v=2";

const FPS = 30;
const configFor = (width, height) => ({
  codec: "avc1.420028", avc: { format: "avc" }, width, height,
  framerate: FPS, bitrate: Math.round(width * height * 6), latencyMode: "realtime",
});

function seek(v, time, signal) {
  return new Promise((resolve, reject) => {
    let timer, callback, sought = false;
    const done = (error) => {
      clearTimeout(timer);
      if (callback != null) v.cancelVideoFrameCallback(callback);
      v.onseeked = v.onerror = null;
      signal.removeEventListener("abort", abort);
      if (error) reject(error); else resolve();
    };
    const abort = () => done(signal.reason);
    timer = setTimeout(() => done(new Error("Video seek timed out")), 10000);
    signal.addEventListener("abort", abort, { once: true });
    // "seeked" can arrive while drawImage still sees the previous frame.
    // A repeated source frame or a background tab may get no callback.
    callback = v.requestVideoFrameCallback?.(() => {
      callback = null;
      if (sought) done();
    });
    const ready = () => {
      sought = true;
      clearTimeout(timer);
      if (callback == null) done();
      else timer = setTimeout(done, 50);
    };
    v.onerror = () => done(v.error);
    if (!time) return ready();
    v.onseeked = ready;
    v.currentTime = time % v.duration;
  });
}

async function encode(canvas, videos, duration, paint, job, config) {
  const { Muxer, ArrayBufferTarget } = await import("./mp4-muxer.mjs?v=1");
  const frames = Math.max(1, Math.ceil(duration * FPS - 1e-5));
  const mux = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: "avc", width: canvas.width, height: canvas.height },
    fastStart: { expectedVideoChunks: frames },
  });
  let failure;
  const encoder = new VideoEncoder({
    output(chunk, meta) {
      try { mux.addVideoChunk(chunk, meta); } catch (e) { failure = e; }
    },
    error(e) { failure = e; },
  });
  try {
    encoder.configure(config);
    for (let i = 0; i < frames; i++) {
      job.signal.throwIfAborted();
      if (failure) throw failure;
      await Promise.all(videos.map((v) => seek(v, i / FPS, job.signal)));
      paint();
      const timestamp = Math.round(i * 1e6 / FPS);
      const end = Math.round(Math.min(duration, (i + 1) / FPS) * 1e6);
      const frame = new VideoFrame(canvas, { timestamp, duration: Math.max(1, end - timestamp) });
      try { encoder.encode(frame, { keyFrame: i % (FPS * 2) === 0 }); }
      finally { frame.close(); }
      if (encoder.encodeQueueSize > 4) await encoder.flush();
      job.tick((i + 1) / (frames + 1));
    }
    await encoder.flush();
    if (failure) throw failure;
    mux.finalize();
    return new Blob([mux.target.buffer], { type: "video/mp4" });
  } finally { if (encoder.state !== "closed") encoder.close(); }
}

export async function makeMovie(canvas, files, draw, job) {
  const videos = files.map(() => document.createElement("video"));
  try {
    const load = () => Promise.all(videos.map((v, i) => openClip(v, files[i], job.signal)));
    await load();
    const duration = Math.max(...videos.map((v) => v.duration));
    if (videos.some((v) => !Number.isFinite(v.duration) || v.duration <= 0)) throw new Error("Missing clip duration");
    const paint = () => draw(videos);
    const config = configFor(canvas.width, canvas.height);
    if (window.VideoEncoder?.isConfigSupported && window.VideoFrame && (await VideoEncoder.isConfigSupported(config).catch(() => null))?.supported) {
      try { return await encode(canvas, videos, duration, paint, job, config); }
      catch (err) {
        if (job.off || !window.MediaRecorder) throw err;
        // A platform encoder can advertise AVC but fail on the first frame.
        console.warn("Switching to real-time recording", err);
        videos.forEach(release);
        await load();
      }
    }
    job.signal.throwIfAborted();
    if (!window.MediaRecorder || !canvas.captureStream) throw new DOMException("Video export isn't available in this browser.", "NotSupportedError");
    const { record } = await import("./record.mjs?v=2");
    return await record(canvas, videos, duration, paint, job);
  } finally { videos.forEach(release); }
}

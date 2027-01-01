/* Real-time fallback for browsers without the frame-by-frame encoder. The only
   track is the canvas, so clips with sound still produce a silent collage. */
export async function record(canvas, videos, duration, paint, job) {
  const formats = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp8", "video/webm"];
  const mimeType = globalThis.MediaRecorder && formats.find((type) => MediaRecorder.isTypeSupported(type));
  if (!mimeType || !canvas.captureStream) throw new Error("This browser can't record video.");

  const stream = canvas.captureStream(30), [track] = stream.getVideoTracks();
  const videoBitsPerSecond = Math.round(Math.max(2e6, Math.min(36e6, canvas.width * canvas.height * 5)));
  const chunks = [];
  let recorder, raf, timer, stopTimer, abort, hidden, check;
  try {
    recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond });
    return await new Promise((resolve, reject) => {
      abort = () => reject(job.signal.reason || new DOMException("Recording cancelled", "AbortError"));
      hidden = () => reject(new Error("Keep the collage open while recording."));
      if (job.off || job.signal.aborted) return abort();
      if (document.hidden) return hidden();
      job.signal.addEventListener("abort", abort);
      document.addEventListener("visibilitychange", hidden);
      window.addEventListener("pagehide", hidden);
      timer = setTimeout(() => reject(new Error("Video recording timed out.")), duration * 1000 + 10000);
      recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
      recorder.onerror = (e) => reject(e.error || new Error("Video recording failed."));
      let finishing = false;
      recorder.onstop = () => {
        if (!finishing || !chunks.length) return reject(new Error("Recording stopped early."));
        // A slow encoder can silently lose the tail. Check metadata only.
        // A streaming container can legitimately have no definite duration.
        const blob = new Blob(chunks, { type: mimeType.split(";")[0] });
        check = document.createElement("video");
        check.preload = "metadata";
        check.onloadedmetadata = () => {
          if (check.duration > 0 && check.duration < duration - 0.15) reject(new Error("Incomplete recording. Try a smaller size."));
          else resolve(blob);
        };
        check.onerror = () => reject(new Error("Unreadable recording."));
        check.src = URL.createObjectURL(blob);
      };

      recorder.start();
      // The first composite can be expensive. Start the clock only after
      // the canvas contains frame zero and the capture track has seen it.
      paint();
      track.requestFrame?.();
      Promise.all(videos.map((v) => v.play())).catch(reject);
      const start = performance.now();
      let frame = 0, cost = 0;
      function draw() {
        if (job.off) return abort();
        const now = performance.now(), time = (now - start) / 1000;
        try {
          if (time + cost >= duration) {
            videos.forEach((v) => v.pause());
            // Let the encoder drain its last frames before the stream is closed.
            stopTimer = setTimeout(() => {
              if (recorder.state === "recording") { finishing = true; recorder.stop(); }
            }, 300);
            return;
          }
          if (videos.some((v) => v.error)) throw new Error("A clip stopped playing.");
          const next = Math.floor(time * 30);
          if (next !== frame) {
            frame = next;
            paint();
            track.requestFrame?.();
            cost = Math.min(0.1, (performance.now() - now) / 1000);
            job.tick(time / duration);
          }
          raf = requestAnimationFrame(draw);
        } catch (e) { reject(e); }
      }
      draw();
    });
  } finally {
    clearTimeout(timer);
    clearTimeout(stopTimer);
    cancelAnimationFrame(raf);
    job.signal.removeEventListener("abort", abort);
    document.removeEventListener("visibilitychange", hidden);
    window.removeEventListener("pagehide", hidden);
    if (check) URL.revokeObjectURL(check.src);
    if (recorder) recorder.onstop = recorder.ondataavailable = null;
    for (const t of stream.getTracks()) t.stop();
    if (recorder?.state === "recording") recorder.stop();
  }
}

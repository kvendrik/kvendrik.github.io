// The workshop's frame meter, at the top of the sidebar (tuner.tsx): the frame rate, the 1% low, draw calls and the
// resolution step, a sparkline of the last frames (a hitch is a spike), and Record: every frame's time with where you
// were, to download or to paste as a summary. The numbers are the game's own meter (perf.ts, as `?fps` shows them);
// the DOM is written at most four times a second, never through React.
import "./perfMeter.css";
import { useEffect, useRef, useState } from "react";
import { downloadTrace, meter, onMeter, quality, recentFrames, recorder, STEPS, traceSummary } from "./perf";

const SPARK = 120; // frames in the sparkline
const spark = new Float32Array(SPARK);
const TOP = 50; // ms at the top of the sparkline
const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function PerfMeter({ settings }: { settings: () => string }) {
  const fps = useRef<HTMLSpanElement>(null);
  const meta = useRef<HTMLSpanElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"idle" | "on" | "done">(recorder.on ? "on" : recorder.n ? "done" : "idle");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d") ?? null;
    let cssW = 0;
    const paint = () => {
      const f = Math.round(meter.fps);
      if (fps.current) {
        fps.current.textContent = `${f} fps`;
        fps.current.dataset.level = meter.fps >= 50 || meter.count < 30 ? "ok" : meter.fps >= 30 ? "low" : "bad";
      }
      if (meta.current) {
        const step = quality.step === 0 ? "full res" : `res ×${STEPS[quality.step]}`;
        meta.current.textContent = `1% low ${meter.low1.toFixed(1)} ms · ${meter.draws} draws · ${step}`;
      }
      if (status.current && recorder.on) status.current.textContent = `Recording ${clock(performance.now() - recorder.t0)} · ${recorder.n.toLocaleString("en")} frames`;
      if (!c || !ctx) return;
      // the sparkline: one bar per frame, height its time; the 60 fps line faint; a spike past 33 ms in the accent
      const w = c.clientWidth,
        h = c.clientHeight,
        r = Math.min(2, devicePixelRatio || 1);
      if (w !== cssW || c.height !== Math.round(h * r)) {
        cssW = w;
        c.width = Math.round(w * r);
        c.height = Math.round(h * r);
      }
      ctx.setTransform(r, 0, 0, r, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const k = recentFrames(spark, SPARK);
      const bw = w / SPARK;
      const y60 = h - (h * (1000 / 60)) / TOP;
      ctx.fillStyle = "rgba(255,255,255,0.09)";
      ctx.fillRect(0, Math.round(y60), w, 1);
      for (let i = 0; i < k; i++) {
        const v = spark[i];
        const bh = Math.max(1, Math.min(h, (h * v) / TOP));
        ctx.fillStyle = v > 33.4 ? "#f3b46b" : v > 20 ? "#a6a6a6" : "#5c5c5c";
        ctx.fillRect((SPARK - k + i) * bw, h - bh, Math.max(1, bw - 0.5), bh);
      }
    };
    if (fps.current) fps.current.textContent = "– fps";
    const stop = onMeter(paint);
    const ended = () => setMode("done");
    recorder.listeners.add(ended);
    return () => {
      stop();
      recorder.listeners.delete(ended);
    };
  }, []);

  const idleText = "Records each frame's time and where you are. Saved only to this computer: nothing is uploaded.";
  const doneText = () => `${clock(recorder.n ? recorder.column("t")[recorder.n - 1] : 0)} · ${recorder.n.toLocaleString("en")} frames recorded. Nothing is uploaded: the file and summary stay with you.`;
  const record = async () => {
    if (recorder.on) {
      recorder.stop();
      setMode("done");
      return;
    }
    setCopied(false);
    await recorder.start(settings);
    setMode("on");
  };
  const copy = async () => {
    const text = traceSummary();
    (window as unknown as { __traceSummary: string }).__traceSummary = text; // for checks (tools/)
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* the text is still in __traceSummary */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 4000);
  };

  return (
    <section className="tw-perf" aria-label="Frame rate">
      <div className="tw-perf-row">
        <span className="tw-perf-fps" ref={fps} data-level="ok" />
        <span className="tw-perf-meta" ref={meta} />
      </div>
      <canvas className="tw-perf-spark" ref={canvas} aria-hidden="true" />
      <div className="tw-perf-row tw-perf-actions">
        <button className={mode === "on" ? "tw-quiet tw-perf-rec tw-perf-rec-on" : "tw-quiet tw-perf-rec"} onClick={record} aria-pressed={mode === "on"}>
          <i aria-hidden="true" />
          {mode === "on" ? "Stop" : "Record"}
        </button>
        {mode === "done" ? (
          <>
            <button className="tw-quiet" onClick={() => void downloadTrace()}>
              Download
            </button>
            <button className="tw-quiet" onClick={() => void copy()}>
              {copied ? "Copied" : "Copy summary"}
            </button>
          </>
        ) : null}
      </div>
      <p className="tw-perf-status" aria-live="polite">
        {mode === "on" ? (
          <>
            <i className="tw-perf-dot" aria-hidden="true" />
            <span ref={status} />
          </>
        ) : mode === "done" ? (
          doneText()
        ) : (
          idleText
        )}
      </p>
    </section>
  );
}

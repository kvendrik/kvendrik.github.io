/* Renders the share film. node film.js og|post [stills]   needs playwright and ffmpeg
   og:   public/piping-hot/og.mp4, 1200x630, what link previews play
   post: public/piping-hot/piping-hot.mp4, 1080x1350, to attach to a post */
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const [kind = "og", stills] = process.argv.slice(2), [W, H] = kind === "og" ? [1200, 630] : [1080, 1350], PUB = path.join(__dirname, "../public"), TMP = process.env.FILM_TMP || require("os").tmpdir();
const type = { html: "text/html", js: "text/javascript", svg: "image/svg+xml", png: "image/png" };
const server = http.createServer((q, r) => { let u = q.url.split("?")[0]; if (u.endsWith("/")) u += "index.html"; const f = u.startsWith("/film/") ? path.join(__dirname, u.slice(6)) : path.join(PUB, u); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": type[f.split(".").pop()] || "x/y" }); r.end(d || ""); }); });
server.listen(0, async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1300, height: 900 } })).newPage();
  p.on("pageerror", e => console.log("ERR", e.message));
  /* inside the game frames: a clock that only moves when told to, and recorded input */
  await p.addInitScript(() => {
    const m = /dpr=([\d.]+)/.exec(location.hash); if (!m) return;
    Object.defineProperty(window, "devicePixelRatio", { value: +m[1] }); let q = [], T = 0; window.requestAnimationFrame = f => q.push(f); performance.now = () => T;
    try { localStorage.setItem("piping-hot-v1", JSON.stringify({ l: Array.from({ length: 8 }, () => ({ t: 1, h: 90, s: 7 })) })); } catch { }
    window.film = {
      sounds: [], S: null, tick() { T += 1000 / 60; const r = q; q = []; r.forEach(f => f(T)); },
      run(d) {
        const step = Sim.step, seen = new WeakMap(), film = this; Sound.wake = () => { }; Sound.music = () => { }; Sound.fx = n => { if (!["boil", "done", "turn", "land", "slide", "chili"].includes(n) || n === "chili") film.sounds.push(n); };
        Sim.step = (S, w, j, l) => { if (document.getElementById("menu").hidden === false) return step(S, w, j, l); const n = seen.get(S) || 0, a = d[n >> 3]; seen.set(S, n + 1); film.S = S; step(S, w, a === "1", a === "2"); };
      },
    };
  });
  await p.goto(`http://localhost:${server.address().port}/film/film.html`);
  await p.evaluate(([w, h, r]) => setup(w, h, r), [W, H, JSON.parse(fs.readFileSync(path.join(__dirname, "film-runs.json")))]);
  const N = Math.round(await p.evaluate(() => LENGTH * FPS)), want = stills ? stills.split(",").map(Number) : null;
  const ff = want ? null : spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", "60", "-i", "-", "-vf", "scale=in_color_matrix=bt601:in_range=full:out_color_matrix=bt709:out_range=tv", "-c:v", "libx264", "-preset", "veryfast", "-crf", "10", "-pix_fmt", "yuv420p", path.join(TMP, kind + "-raw.mp4")], { stdio: ["pipe", "inherit", "inherit"] });
  for (let i = 0; i < N; i += 20) {
    const F = await p.evaluate(([i, n]) => { const o = []; for (let k = i; k < n; k++) o.push(render(k)); return o; }, [i, Math.min(N, i + 20)]);
    F.forEach((f, k) => { const d = Buffer.from(f.split(",")[1], "base64"); if (ff) ff.stdin.write(d); else if (want.includes(i + k)) fs.writeFileSync(path.join(TMP, `still-${kind}-${i + k}.jpg`), d); });
  }
  if (ff) {
    ff.stdin.end(); await new Promise(r => ff.on("close", r)); fs.writeFileSync(path.join(TMP, kind + ".pcm"), Buffer.from(await p.evaluate(() => soundtrack()), "base64"));
    const out = path.join(PUB, "piping-hot", kind === "og" ? "og.mp4" : "piping-hot.mp4");
    await new Promise(r => spawn("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(TMP, kind + "-raw.mp4"), "-f", "s16le", "-ar", "48000", "-ac", "2", "-i", path.join(TMP, kind + ".pcm"), "-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-crf", kind === "og" ? "25" : "20", "-maxrate", kind === "og" ? "3500k" : "9000k", "-bufsize", kind === "og" ? "7000k" : "18000k", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-af", "loudnorm=I=-15:TP=-2:LRA=9", "-ar", "48000", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out], { stdio: "inherit" }).on("close", r));
    console.log(out, (fs.statSync(out).size / 1e6).toFixed(2) + " MB", N + " frames");
  }
  await b.close(); server.close();
});

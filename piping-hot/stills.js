/* Renders og.jpg and the icons. node stills.js   needs playwright and ffmpeg */
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const PUB = path.join(__dirname, "../public"), OUT = path.join(PUB, "piping-hot"), type = { html: "text/html", js: "text/javascript" };
const server = http.createServer((q, r) => { const u = q.url.split("?")[0], f = u.startsWith("/film/") ? path.join(__dirname, u.slice(6)) : path.join(PUB, u); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": type[f.split(".").pop()] || "x/y" }); r.end(d || ""); }); });
server.listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on("pageerror", e => console.log("ERR", e.message)); await p.goto(`http://localhost:${server.address().port}/film/stills.html`);
  const buf = async js => Buffer.from((await p.evaluate(js)).split(",")[1], "base64"), tmp = path.join(require("os").tmpdir(), "og2x.png");
  fs.writeFileSync(tmp, await buf("og()")); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-vf", "scale=1200:630:flags=lanczos", "-q:v", "2", "-update", "1", path.join(OUT, "og.jpg")]);
  for (const [n, s] of [["icon-512", 512], ["icon-192", 192], ["apple-touch-icon", 180], ["favicon-32", 32]]) fs.writeFileSync(path.join(OUT, n + ".png"), await buf(`icon(${s})`));
  await b.close(); server.close();
});

/* Finds runs that look good on camera: long jumps, few dives. Writes film-runs.json (one digit per 1/15 s, as in demos.js). */
const S = require("../public/piping-hot/sim.js"), L = require("../public/piping-hot/levels.js"), V = require("./solve.js"), fs = require("fs");
const one = l => {
  const w = L.buildLevel(S, l); w.drain = 0; const f = V.field(w, w.goal.x, w.goal.y - 1, -2, w.X + 4);
  let B = [{ s: S.newState(w), p: null, a: 0, pen: 0 }];
  for (let n = 0; n < 900; n++) {
    const N = new Map();
    for (const b of B) for (let a = 0; a < 3; a++) {
      const s = S.clone(b.s); s.ev = [];
      for (let i = 0; i < V.HOLD; i++) S.step(s, w, a === 1, a === 2);
      const ev = s.ev.map(e => e[0]); s.ev = null;
      const pen = b.pen + (ev.includes("dive") ? 14 : 0) + (a === 2 ? .6 : 0) + (ev.includes("jump") ? .5 : 0) + (ev.includes("hurt") ? 40 : 0) - (ev.includes("star") ? 12 : 0) - (ev.includes("smash") ? 2 : 0) - ev.filter(e => e === "chili").length * .4;
      const node = { s, p: b, a, pen };
      if (s.done) { const o = []; for (let q = node; q.p; q = q.p) o.push(q.a); return o.reverse().join(""); }
      if (s.falls) continue; const d = f(s.x, s.y - .3); if (d >= 1e6) continue; node.d = d + pen - s.pace * 2;
      const k = [Math.round(s.x * 3), Math.round(s.y * 3), Math.round(s.vy / 3), s.main, s.dir, s.can, +s.j, +s.sliding, +(s.dash > 0), s.zip].join();
      const o = N.get(k); if (!o || o.d > node.d) N.set(k, node);
    }
    B = [...N.values()].sort((a, b) => a.d - b.d).slice(0, 260); if (!B.length) return null;
  }
  return null;
};
if (process.argv[2]) { const l = +process.argv[2]; process.stdout.write(JSON.stringify(one(l))); }
else {
  const { execFile } = require("child_process");
  Promise.all([...Array(8).keys()].map(l => new Promise(r => execFile(process.execPath, [__filename, l], (e, o) => r(e ? null : JSON.parse(o)))))).then(R => {
    fs.writeFileSync(__dirname + "/film-runs.json", JSON.stringify(R));
    R.forEach((d, l) => { if (!d) return console.log(l, "none"); const w = L.buildLevel(S, l); w.drain = 0; const s = S.newState(w); s.ev = []; const o = []; for (let n = 0; n < d.length * 8 && !s.done; n++) { const a = d[n >> 3]; S.step(s, w, a === "1", a === "2"); for (const e of s.ev) if (!["chili", "land", "crack", "boil", "shock", "turn"].includes(e[0])) o.push(s.t.toFixed(1) + e[0]); s.ev = []; } console.log(l, s.done, s.t.toFixed(1), o.join(" ")); });
  });
}

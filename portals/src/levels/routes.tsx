// M5: the route checks on the page. The same checks as test/routes.ts (routeSim.ts: the game's own walking, raycast and
// landing() in the cistern) run against the level being edited, a slice at a time so the page stays responsive, again a
// moment after each edit (Auto) or on Run. Each check is green or red; a click shows how it went: on the plan and in the
// 3D view, the walk, the throws and where each portal landed (orange 0, blue 1), the starts a "can't reach" search tried.
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import * as THREE from "three/webgpu";
import { CISTERN, CISTERN_ROOM } from "../29-portal/world";
import { HALF } from "../29-portal/portal";
import * as L from "./store";
import { routeChecks, type RouteCheck, type V3 } from "./routeSim";
import { subscribeTools, T } from "./tools";

const PORTAL_COL = ["#f39a4b", "#6ab0ff", "#c9c9c9", "#c9c9c9"];

// ---- the runner
export const R = {
  results: [] as RouteCheck[],
  total: 56,
  running: false,
  doneRev: "",
  runRev: "",
  auto: true,
  shown: null as number | null,
  open: false,
  ms: 0
};
const subs = new Set<() => void>();
let ver = 0;
const emit = () => {
  ver++;
  for (const f of subs) f();
};
export const useRoutes = () => {
  useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => ver);
  return R;
};

// The checks are the cistern's (its routes, by its spots and boxes): on another level there are none to run, and the badge
// says so instead of a red count. (A level's own checks are its intent checks and recorded runs: checksUi.tsx.)
export const ROUTES_LEVEL = "cistern";
export const routesApply = () => L.S.level.id === ROUTES_LEVEL;

// The spots the checks read: the level's (its lure, its start in room.start), else the code's.
const spotsNow = () => ({ ...CISTERN, ...((L.S.level.spots ?? {}) as Partial<typeof CISTERN>) }) as typeof CISTERN;

// (`prev`: the last finished run's results, back in place when a run is stopped half way)
let job: { it: Generator<RouteCheck | null, RouteCheck[]>; timer: number; prev: RouteCheck[] } | null = null;
function stop() {
  if (!job) return;
  window.clearTimeout(job.timer);
  try {
    job.it.return([]);
  } catch {
    /* already done */
  }
  R.results = job.prev;
  job = null;
  R.running = false;
}
export function runRoutes() {
  stop();
  if (T.playing || !routesApply()) return emit();
  const prev = R.results;
  const it = routeChecks({ room: CISTERN_ROOM, spots: spotsNow() });
  const got: RouteCheck[] = [];
  const rev = L.rev();
  const t0 = performance.now();
  R.running = true;
  R.runRev = rev;
  R.results = got;
  emit();
  const slice = () => {
    if (!job) return;
    // 40 ms a go, then the frame is drawn: about 1.5 s of checks in all, so a few seconds on a real GPU (each slice waits
    // for a frame, which under SwiftShader takes up to a second)
    const end = performance.now() + 40;
    try {
      while (performance.now() < end) {
        const r = it.next();
        if (r.done) {
          job = null;
          R.running = false;
          R.doneRev = rev;
          R.total = got.length;
          R.ms = performance.now() - t0;
          return emit();
        }
        if (r.value) got.push(r.value);
      }
    } catch (e) {
      job = null;
      R.running = false;
      L.S.message = `The route checks stopped: ${(e as Error).message}`;
      L.emit();
      return emit();
    }
    emit();
    job.timer = window.setTimeout(slice, 0);
  };
  job = { it, timer: window.setTimeout(slice, 0), prev };
}
// Stop a run (scripts; the results so far stay).
export function stopRoutes() {
  if (!job) return;
  window.clearTimeout(job.timer);
  job = null;
  R.running = false;
  emit();
}
// Play has the frame: a run under way stops (the last results stay, marked edited since if they are), and starts again
// a moment after you're back, when Auto is on and the level changed since.
{
  let was = false;
  let timer = 0;
  subscribeTools(() => {
    if (T.playing === was) return;
    was = T.playing;
    window.clearTimeout(timer);
    if (T.playing) {
      if (job) (stop(), emit());
      return;
    }
    if (R.auto && routesApply() && (routesStale() || !R.results.length)) timer = window.setTimeout(() => T.playing || job || runRoutes(), 1200);
  });
}
// Auto: again 1.2 s after the level last changed (not mid-drag, not while playing).
{
  let timer = 0;
  let lastRev = "";
  L.subscribe(() => {
    const rev = L.rev();
    if (rev === lastRev) return;
    lastRev = rev;
    if (job) stop();
    window.clearTimeout(timer);
    if (!R.auto || !routesApply()) return;
    timer = window.setTimeout(function go() {
      if (T.playing || document.body.classList.contains("lv-dragging")) return void (timer = window.setTimeout(go, 600));
      runRoutes();
    }, 1200);
  });
}
export const routesStale = () => R.doneRev !== L.rev();
export function showRoute(n: number | null) {
  R.shown = R.shown === n ? null : n;
  emit();
}
export const shownCheck = () => (R.shown === null ? null : R.results.find((r) => r.n === R.shown) ?? null);

// ---- the summary in the foot line, which opens the panel
export function RouteBadge() {
  const r = useRoutes();
  useSyncExternalStore(L.subscribe, L.version);
  useSyncExternalStore(subscribeTools, () => T.playing);
  if (T.playing) return null;
  if (!routesApply())
    return (
      <span className="lv-route-badge lv-rb-none" title="The route checks (test/routes.ts) are the cistern's portal routes: there are none for this level. Its own checks are in the Checks and stage panel (intent checks, recorded runs).">
        No route checks
      </span>
    );
  const fails = r.results.filter((x) => !x.ok).length;
  const done = !r.running && r.results.length > 0;
  const stale = done && routesStale();
  const cls = r.running || stale || !r.results.length ? "lv-rb-wait" : fails ? "lv-rb-bad" : "lv-rb-good";
  return (
    <button className={"lv-route-badge " + cls} onClick={() => ((R.open = !R.open), emit())} aria-expanded={r.open} title="The route checks (test/routes.ts) against this level: open the list">
      Routes {r.running ? `${r.results.length}/${r.total}…` : r.results.length ? `${r.results.length - fails}/${r.results.length}` : "not run"}
      {done && !stale && (fails ? ` · ${fails} red` : " ✓")}
      {stale && " · edited since"}
    </button>
  );
}

// ---- the panel: every check, green or red, by route; click one to show it
export function RoutesPanel() {
  const r = useRoutes();
  const [onlyRed, setOnlyRed] = useState(false);
  useEffect(() => {
    // first run once the page is up
    const t = window.setTimeout(() => R.results.length || R.running || runRoutes(), 2500);
    return () => window.clearTimeout(t);
  }, []);
  if (!r.open || T.playing || !routesApply()) return null;
  const fails = r.results.filter((x) => !x.ok).length;
  const groups = new Map<string, RouteCheck[]>();
  for (const c of r.results) if (!onlyRed || !c.ok) groups.set(c.group, [...(groups.get(c.group) ?? []), c]);
  const shown = shownCheck();
  return (
    <section className="lv-routes" aria-label="Route checks">
      <header>
        <b>Routes</b>
        <span className={fails ? "lv-bad" : "lv-good"}>
          {r.running ? `running ${r.results.length}/${r.total}` : `${r.results.length - fails}/${r.results.length} pass`}
          {!r.running && r.ms > 0 && <span className="lv-dim"> · {(r.ms / 1000).toFixed(1)} s</span>}
        </span>
        <span className="lv-spacer" />
        <label className="lv-inl" title="Run again a moment after each edit">
          <input type="checkbox" checked={r.auto} onChange={(e) => ((R.auto = e.target.checked), emit(), R.auto && routesStale() && runRoutes())} /> auto
        </label>
        <label className="lv-inl"><input type="checkbox" checked={onlyRed} onChange={(e) => setOnlyRed(e.target.checked)} /> red only</label>
        <button className="lv-small" onClick={runRoutes} disabled={r.running} title="Run the checks against the level as it is now">Run</button>
        <button className="lv-small" onClick={() => ((R.open = false), emit())} aria-label="Close the route checks">×</button>
      </header>
      {routesStale() && !r.running && r.results.length > 0 && <p className="lv-note lv-routes-stale">The level changed since these ran{r.auto ? "; running again shortly" : ": Run"}.</p>}
      <div className="lv-routes-list">
        {[...groups].map(([g, list]) => (
          <div key={g} className="lv-routes-group">
            <div className="lv-routes-gname">
              {g} <span className="lv-count">{list.filter((c) => c.ok).length}/{list.length}</span>
            </div>
            {list.map((c) => (
              <button key={c.n} className={"lv-route" + (c.ok ? "" : " lv-route-bad") + (r.shown === c.n ? " lv-route-on" : "")} onClick={() => showRoute(c.n)} title={c.detail || c.name}>
                <i className={"lv-dot " + (c.ok ? "lv-dot-ok" : "lv-dot-bad")} /> <span className="lv-route-n">{c.n}</span> {c.name}
              </button>
            ))}
          </div>
        ))}
      </div>
      {shown && (
        <div className="lv-routes-detail">
          <b>{shown.n}. {shown.ok ? "Passes" : "Fails"}</b> <span className="lv-dim">{shown.group}</span>
          {shown.detail && <p className="lv-mono">{shown.detail.length > 400 ? shown.detail.slice(0, 400) + "…" : shown.detail}</p>}
          <p className="lv-dim">
            {shown.throws.length ? `${shown.throws.length} throw${shown.throws.length > 1 ? "s" : ""}` : "no throws"} · {shown.walk.length ? `walked ${shown.walk.reduce((n, s) => n + s.length, 0)} steps` : "no walk"}
            {shown.marks.length ? ` · ${shown.marks.length} starts tried` : ""}
          </p>
        </div>
      )}
    </section>
  );
}

// ---- the shown check on the plan (an SVG group in the plan's metres)
export function RoutePlan() {
  useRoutes();
  const c = shownCheck();
  if (!c || T.playing) return null;
  const wallSeg = (pos: V3, normal: V3, size: number) => {
    // a wall portal seen from above: a line along the wall, its width
    const hx = HALF.x * size;
    const t = [-normal[2], normal[0]];
    const l = Math.hypot(t[0], t[1]) || 1;
    return [pos[0] - (t[0] / l) * hx, pos[2] - (t[1] / l) * hx, pos[0] + (t[0] / l) * hx, pos[2] + (t[1] / l) * hx];
  };
  return (
    <g className="lv-route-plan" pointerEvents="none">
      {c.walk.map((s, i) => <polyline key={"w" + i} className="lv-route-walk" points={s.map((p) => `${p[0]},${p[2]}`).join(" ")} />)}
      {c.marks.map((p, i) => <circle key={"m" + i} className="lv-route-mark" cx={p[0]} cy={p[2]} r={0.18} />)}
      {c.throws.map((t, i) => (
        <g key={"t" + i}>
          <line className={"lv-route-throw" + (t.ok ? "" : " lv-route-miss")} x1={t.from[0]} y1={t.from[2]} x2={(t.pos ?? t.at)[0]} y2={(t.pos ?? t.at)[2]} style={{ stroke: t.ok ? PORTAL_COL[t.index] : undefined }} />
          {!t.ok && <path className="lv-route-x" d={`M${t.at[0] - 0.3},${t.at[2] - 0.3} l0.6,0.6 m0,-0.6 l-0.6,0.6`} />}
        </g>
      ))}
      {c.portals.map((p) =>
        Math.abs(p.normal[1]) > 0.5 ? (
          <ellipse key={"p" + p.index} className="lv-route-portal" cx={p.pos[0]} cy={p.pos[2]} rx={HALF.x * p.size} ry={HALF.y * p.size} style={{ stroke: PORTAL_COL[p.index] }} />
        ) : (
          (() => {
            const [x1, y1, x2, y2] = wallSeg(p.pos, p.normal, p.size);
            return <line key={"p" + p.index} className="lv-route-portal lv-route-portal-wall" x1={x1} y1={y1} x2={x2} y2={y2} style={{ stroke: PORTAL_COL[p.index] }} />;
          })()
        )
      )}
    </g>
  );
}

// ---- the shown check in the 3D view: the walk, the throws, the portals as ovals
export function Route3D() {
  useRoutes();
  const scene = useThree((s) => s.scene);
  const c = shownCheck();
  const obj = useMemo(() => {
    if (!c) return null;
    const g = new THREE.Group();
    const lines = (pts: number[], colour: string, opacity = 1) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      const m = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: colour, depthTest: false, transparent: true, opacity }));
      m.renderOrder = 13;
      m.frustumCulled = false;
      g.add(m);
    };
    const walk: number[] = [];
    for (const s of c.walk) for (let i = 1; i < s.length; i++) walk.push(s[i - 1][0], s[i - 1][1] + 0.05, s[i - 1][2], s[i][0], s[i][1] + 0.05, s[i][2]);
    if (walk.length) lines(walk, "#ffffff", 0.85);
    for (const t of c.throws) lines([...t.from, ...(t.pos ?? t.at)], t.ok ? PORTAL_COL[t.index] : "#e0766a", 0.6);
    const marks: number[] = [];
    for (const m of c.marks) marks.push(m[0] - 0.2, m[1] + 0.02, m[2], m[0] + 0.2, m[1] + 0.02, m[2], m[0], m[1] + 0.02, m[2] - 0.2, m[0], m[1] + 0.02, m[2] + 0.2);
    if (marks.length) lines(marks, "#f3b46b");
    for (const p of c.portals) {
      const pts: number[] = [];
      const n = new THREE.Vector3(...p.normal);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
      for (let i = 0; i < 48; i++) {
        const a0 = (i / 48) * Math.PI * 2, a1 = ((i + 1) / 48) * Math.PI * 2;
        for (const a of [a0, a1]) {
          const v = new THREE.Vector3(Math.cos(a) * HALF.x * p.size, Math.sin(a) * HALF.y * p.size, 0.03).applyQuaternion(q).add(new THREE.Vector3(...p.pos));
          pts.push(v.x, v.y, v.z);
        }
      }
      lines(pts, PORTAL_COL[p.index]);
    }
    return g;
  }, [c]);
  useEffect(() => {
    if (!obj) return;
    scene.add(obj);
    return () => {
      scene.remove(obj);
      obj.traverse((o) => {
        const m = o as THREE.LineSegments;
        if (m.geometry) m.geometry.dispose();
        if (m.material) (m.material as THREE.Material).dispose();
      });
    };
  }, [obj, scene]);
  return null;
}

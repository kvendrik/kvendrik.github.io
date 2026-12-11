// Studio M7 on the Levels page's review (review.tsx hangs these in): the role menu beside Copy for Claude, a whole-level
// proposal in the review panel (its brief, variants with Play, the solver's report and intent checks as sent and as
// solved here, the recorded route, the shortcuts kept; Accept or Reject), its recorded route on the plan, and the
// camera a pin is dropped from (so "Look" opens the exact shot). The state is proposals.ts's.
import * as THREE from "three/webgpu";
import type { V3 } from "../ours/level";
import type { PinView, ViewRef } from "./changes";
import { checksOf, type CheckRun } from "./checks";
import { ROLES, type Role } from "./levelProposal";
import * as Rv from "./proposals";
import { R } from "./proposals";
import * as L from "./store";
import { useStore } from "./ui";
import { cam } from "./storyUi";
import { startPlay } from "./play";
import { solverState, useSolver } from "./checksUi";
import "./planUi"; // (the Plan panel: the brief, beats, intended route and intent checks; a hook panel)

const r3 = (v: number) => Math.round(v * 1000) / 1000;

// ---- the camera a pin keeps: the 3D view's, looking where it looks (or at the pin, when it was dropped on the plan)
export function camView(lookAt?: V3): PinView | undefined {
  const c = cam.camera as THREE.PerspectiveCamera | null;
  if (!c) return undefined;
  const t = lookAt ? new THREE.Vector3(...lookAt) : new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion).multiplyScalar(6).add(c.position);
  return { position: [r3(c.position.x), r3(c.position.y), r3(c.position.z)], target: [r3(t.x), r3(t.y), r3(t.z)], fov: c.fov ? Math.round(c.fov) : 60 };
}
let looks = 0;
export const pinShot = (id: string, v: PinView): ViewRef => ({ id: `${id}@${++looks}`, label: `Pin ${id.replace(/^pin-/, "")}`, position: v.position, target: v.target, fov: v.fov });

// ---- the role menu: what the agent is asked to do, written into Copy for Claude with the brief
export function RoleMenu() {
  useStore();
  return (
    <label className="lv-role" title={`What Copy for Claude asks the agent to do: ${Rv.ROLE_INFO[R.role].about}`}>
      <span className="lv-dim">ask to</span>
      <select value={R.role} onChange={(e) => Rv.setRole(e.target.value as Role)} aria-label="What the agent is asked to do">
        {ROLES.map((r) => <option key={r} value={r} title={Rv.ROLE_INFO[r].about}>{Rv.ROLE_INFO[r].label}</option>)}
      </select>
    </label>
  );
}

// ---- the proposals menu's new levels
export function LevelProposalItems({ close }: { close: () => void }) {
  if (!R.repo.levels.length) return null;
  return (
    <>
      <p className="lv-note lv-menu-head">New levels</p>
      {R.repo.levels.map((p) => {
        const here = R.levelProp?.p.level === p.level && R.levelProp.n === p.n;
        const tag = Rv.isRejected(p.level, p.n) ? "rejected" : L.levelList().some((e) => e.id === p.level && !e.made) ? "added" : here ? R.levelProp!.state : "";
        return (
          <button key={p.level + p.n} role="menuitem" className={"lv-menu-item" + (here ? " lv-item-sel" : "")} onClick={() => (close(), Rv.openLevelProposal(p.level, p.n))}>
            <span className="lv-menu-title">
              <b>{p.level} #{p.n}</b> {p.title ?? ""} <span className="lv-count">{(p.variants ?? []).map((v) => v.id).join(" / ")}{tag ? ` · ${tag}` : ""}</span>
            </span>
            {p.brief?.length ? <span className="lv-note">{p.brief.join(" ")}</span> : p.why && <span className="lv-note">{p.why}</span>}
          </button>
        );
      })}
    </>
  );
}

// ---- a whole-level proposal in the review panel
const tick = (ok: boolean | undefined) => (ok === undefined ? "…" : ok ? "✓" : "✗");
export function LevelProposalSection({ onView }: { onView: (v: ViewRef) => void }) {
  useStore();
  const sv = useSolver();
  const lp = R.levelProp;
  const v = Rv.levelPropVariant();
  if (!lp || !v) return null;
  const s = v.solver;
  const edited = Rv.levelPropEdited();
  const live = sv.intent ?? null;
  const liveOf = (id: string) => live?.find((x) => x.id === id);
  const route = checksOf(v.level).find((c) => c.id === v.route.check);
  const views = v.level.views ?? [];
  return (
    <div className="lv-lp">
      <h2>
        New level {lp.p.level} {lp.n !== "0" ? `#${lp.n}` : "(pasted)"}
        <span className="lv-dim"> · by {lp.p.by} · {lp.state === "open" ? "to review" : lp.state}</span>
      </h2>
      <p className="lv-rv-title">{lp.p.title}</p>
      {lp.p.brief.length > 0 && (
        <blockquote className="lv-lp-brief" aria-label="The brief">
          {lp.p.brief.map((b, i) => <p key={i}>{b}</p>)}
        </blockquote>
      )}
      <p className="lv-why">{lp.p.why}</p>
      <div className="lv-seg lv-rv-variants" role="group" aria-label="Variant">
        {lp.p.variants.map((x) => (
          <button key={x.id} className={x.id === lp.variant ? "lv-on" : ""} aria-pressed={x.id === lp.variant} onClick={() => (edited && x.id !== lp.variant && !confirm(`Your edits to ${lp.variant} go when ${x.id} opens. Open ${x.id}?`) ? null : Rv.openVariant(x.id))} title={x.id === lp.variant ? "Open now" : `Open variant ${x.id} in its place (the page starts again on it)`}>
            {x.id}: {x.label}
          </button>
        ))}
      </div>
      {v.why && <p className="lv-note">{v.why}</p>}
      <div className="lv-row lv-rv-actions">
        <button className="lv-primary" onClick={() => startPlay()} title={`Play variant ${v.id} from its start (Esc comes back)`}>Play {v.id}</button>
        {views.map((w) => <button key={w.id} className="lv-small" onClick={() => onView({ ...w, id: `${w.id}@${++looks}` })}>{w.label}</button>)}
      </div>
      <h3>Solver, as sent</h3>
      <p className={s.reachable ? "lv-good" : "lv-bad"}>
        {s.reachable ? `Exit in ${s.pairs} portal pair${s.pairs === 1 ? "" : "s"} (${s.shots} shots) at fewest` : "Exit not reachable"}; {s.unreachable} unreachable place{s.unreachable === 1 ? "" : "s"}, {s.softlocks} soft-lock{s.softlocks === 1 ? "" : "s"}
        {s.zeroPortal ? "; reachable without a portal" : ""}.
      </p>
      <p className="lv-note">
        Recorded route ({v.route.check}, the solver's shortest route replayed in the game's walking): {v.route.detail}.
        <label className="lv-lp-show">
          <input type="checkbox" checked={R.showRoute} onChange={(e) => ((R.showRoute = e.target.checked), L.emit())} /> on the plan
        </label>
        {route && (route as CheckRun).shots?.length ? ` ${(route as CheckRun).shots.length} shots.` : ""}
      </p>
      <h3>Intent checks</h3>
      <ul className="lv-lp-intent">
        {v.intent.map((x) => {
          const now = liveOf(x.id);
          return (
            <li key={x.id} className={(now ? now.ok : x.ok) ? "lv-good" : "lv-bad"} title={now ? `Here, now: ${now.detail}` : `As sent: ${x.detail}`}>
              <span className="lv-lp-tick">{tick(x.ok)}</span>
              <span className="lv-lp-tick" title="solved here, on the level as it stands">{solverState.running && !now ? "…" : tick(now?.ok)}</span> {x.text}
              <span className="lv-dim"> ({now?.detail ?? x.detail})</span>
            </li>
          );
        })}
      </ul>
      <p className="lv-note">First mark: as sent; second: solved here, on the level as it stands{edited ? " (you've changed it)" : ""}.</p>
      {(v.shortcuts.length > 0 || v.found.length > 0) && (
        <>
          <h3>Shortcuts kept ({v.shortcuts.length} of {v.found.length} found)</h3>
          <ul className="lv-lp-short">
            {v.shortcuts.map((k, i) => (
              <li key={i}>
                <span className="lv-mono">{k.move}</span>
                <span className="lv-note"> {k.why}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="lv-row lv-rv-actions">
        {lp.state !== "accepted" && <button className="lv-primary" onClick={Rv.acceptLevel} title="Keep this variant as a hidden level (here now; Copy for Claude asks an agent to add it to the game)">Accept {v.id}</button>}
        <button onClick={() => confirm(`Reject ${lp.p.level} #${lp.n}? It is forgotten in this browser.`) && Rv.rejectLevel()} title="Forget this proposed level here (Copy for Claude says you rejected it)">Reject</button>
      </div>
      {lp.state === "accepted" && <p className="lv-good">Accepted: a hidden level here (the level menu has it). Copy for Claude asks to add it to the game.</p>}
    </div>
  );
}

// ---- on the plan: the proposal's recorded route (the check it carries), its shots as numbered marks
export function LevelProposalPlan() {
  useStore();
  const v = Rv.levelPropVariant();
  if (!v || !R.showRoute) return null;
  const c = checksOf(v.level).find((x) => x.id === v.route.check) as CheckRun | undefined;
  if (!c || c.kind !== "run") return null;
  const pts: string[] = [];
  for (let k = 0; k + 4 < c.path.length; k += 5) pts.push(`${c.path[k + 1]},${c.path[k + 3]}`);
  return (
    <g className="lv-lp-plan" pointerEvents="none">
      <polyline className="lv-lp-route" points={pts.join(" ")} />
      {c.shots.map((s, i) => (
        <g key={i}>
          <line className="lv-lp-aim" x1={s.eye[0]} y1={s.eye[2]} x2={s.at[0]} y2={s.at[2]} />
          <circle className="lv-lp-shot" cx={s.at[0]} cy={s.at[2]} r={0.3} />
        </g>
      ))}
    </g>
  );
}

// script handle (screenshots, tests): the 3D view's camera
if (typeof window !== "undefined") Object.assign(window as unknown as Record<string, unknown>, { __levelsCam: cam });

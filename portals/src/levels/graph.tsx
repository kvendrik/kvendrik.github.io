// The level graph (the studio, M6; LEVELS.md "Links between levels"): every level as a plan sketch, the links between
// their doorways as arrows (the registry's, levels/index.json), a link that can't stand in red (a doorway missing, the
// two doorways not the same size or outside, a shown level linking to one not at Ready), a test link (followed only
// with ?links=<flag>, or hidden to hidden, to a level not Ready) dashed amber, a good one green. Click an arrow: both
// doorways side by side, what differs, and "Copy the vestibule across" into the level open here. Each level's budget
// as four small bars (levels/budgets.json, the last check's estimates: src/levels/budget.ts). A panel on the page's
// hook slot (hooks.ts addPanel), so the page's layout isn't touched.
import { useMemo, useState } from "react";
import "./graph.css";
import { LEVEL_SPECIALS } from "../29-portal/world";
import { boxesOf, type LevelFile } from "../ours/level";
import { LEVEL_INDEX, startLevelId } from "../ours/levels";
import { allLinks, copyVestibule, doorwayIn, linkFindings, outsideOf, parseRef, type ListedLink, type LinkFinding } from "../ours/levelLinks";
import budgetsFile from "../../levels/budgets.json";
import { BUDGET_KEYS, type BudgetsFile } from "./budget";
import { addPanel } from "./hooks";
import { useStore } from "./ui";
import * as L from "./store";

const BUDGETS = budgetsFile as unknown as BudgetsFile;
type Node = { id: string; label: string; stage: string; hidden: boolean; level: LevelFile | null; open: boolean };
type Edge = { link: ListedLink; from: number; to: number; findings: LinkFinding[]; state: "ok" | "test" | "bad" };

// ---- the levels, in the order the chain runs (from the start level along its links), then the rest
function graph(): { nodes: Node[]; edges: Edge[] } {
  const list = L.levelList();
  const links = allLinks(LEVEL_INDEX);
  const byId = new Map(list.map((e) => [e.id, e]));
  const order: string[] = [];
  const visit = (id: string) => {
    if (order.includes(id) || !byId.has(id)) return;
    order.push(id);
    for (const k of links) if (parseRef(k.from)?.level === id) visit(parseRef(k.to)?.level ?? "");
  };
  visit(startLevelId());
  for (const e of list) if (!e.hidden) visit(e.id);
  for (const e of list) visit(e.id);
  const level = (id: string) => (byId.has(id) ? L.levelById(id) : null);
  const nodes: Node[] = order.map((id) => {
    const e = byId.get(id)!;
    const l = level(id);
    return { id, label: e.label, stage: l?.stage ?? e.stage, hidden: !!e.hidden, level: l, open: id === L.S.level.id };
  });
  const world = { level: (id: string) => nodes.find((n) => n.id === id)?.level ?? null, entry: (id: string) => LEVEL_INDEX.levels.find((e) => e.id === id) };
  const edges: Edge[] = [];
  for (const k of links) {
    const f = parseRef(k.from), t = parseRef(k.to);
    const from = nodes.findIndex((n) => n.id === f?.level), to = nodes.findIndex((n) => n.id === t?.level);
    if (from < 0) continue;
    const findings = linkFindings(k, world);
    const state = findings.some((x) => x.level === "error") || to < 0 ? "bad" : findings.some((x) => x.code === "link-test") || k.flag ? "test" : "ok";
    edges.push({ link: k, from, to: to < 0 ? from : to, findings, state });
  }
  return { nodes, edges };
}

// ---- a level's plan, top down: its boxes' footprints (floors pale, the rest darker), its doorways marked
type Box = { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number }; kind: string };
function boxesIn(l: LevelFile): Box[] {
  try {
    return boxesOf(l, LEVEL_SPECIALS).boxes as unknown as Box[];
  } catch {
    return [];
  }
}
function Sketch({ level, w, h, focus, mark }: { level: LevelFile; w: number; h: number; focus?: { x: number; z: number; r: number }; mark?: string[] }) {
  const boxes = useMemo(() => boxesIn(level), [level]);
  const ins = level.room.inside;
  const [x0, z0, x1, z1] = focus ? [focus.x - focus.r, focus.z - focus.r, focus.x + focus.r, focus.z + focus.r] : [ins.min[0] - 1.5, ins.min[2] - 1.5, ins.max[0] + 1.5, ins.max[2] + 1.5];
  const s = Math.min(w / (x1 - x0), h / (z1 - z0));
  const ox = (w - (x1 - x0) * s) / 2, oz = (h - (z1 - z0) * s) / 2;
  const X = (x: number) => ox + (x - x0) * s, Z = (z: number) => oz + (z - z0) * s;
  const shown = boxes.filter((b) => b.kind !== "hidden" && b.max.x > x0 && b.min.x < x1 && b.max.z > z0 && b.min.z < z1);
  const floors = shown.filter((b) => b.kind === "floor" || b.kind === "water" || b.kind === "soil");
  const solid = shown.filter((b) => !floors.includes(b));
  const doors = Object.keys(level.spots ?? {}).map((k) => ({ k, d: doorwayIn(level, k) })).filter((x) => x.d);
  return (
    <svg className="lv-graph-sketch" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {floors.map((b, i) => <rect key={"f" + i} className="lv-graph-floor" x={X(b.min.x)} y={Z(b.min.z)} width={Math.max(0.5, (b.max.x - b.min.x) * s)} height={Math.max(0.5, (b.max.z - b.min.z) * s)} />)}
      {solid.map((b, i) => <rect key={"s" + i} className="lv-graph-solid" x={X(b.min.x)} y={Z(b.min.z)} width={Math.max(0.5, (b.max.x - b.min.x) * s)} height={Math.max(0.5, (b.max.z - b.min.z) * s)} />)}
      {doors.map(({ k, d }) => {
        const n = [d!.normal[0], d!.normal[2]], side = [-n[1], n[0]];
        const a = [d!.pos[0] - (side[0] * d!.width) / 2, d!.pos[2] - (side[1] * d!.width) / 2], b = [d!.pos[0] + (side[0] * d!.width) / 2, d!.pos[2] + (side[1] * d!.width) / 2];
        const on = mark?.includes(k);
        return (
          <g key={k} className={"lv-graph-door" + (on ? " lv-on" : "")}>
            <line x1={X(a[0])} y1={Z(a[1])} x2={X(b[0])} y2={Z(b[1])} />
            <line x1={X(d!.pos[0])} y1={Z(d!.pos[2])} x2={X(d!.pos[0] + n[0] * 1.6)} y2={Z(d!.pos[2] + n[1] * 1.6)} />
            {focus && <text x={X(d!.pos[0] + n[0] * 2.2)} y={Z(d!.pos[2] + n[1] * 2.2) + 3}>{k}</text>}
          </g>
        );
      })}
    </svg>
  );
}

// ---- a level's budget, four bars (the last check's estimates)
function Bars({ id }: { id: string }) {
  const b = BUDGETS.levels?.[id];
  if (!b) return <div className="lv-note">no budget numbers yet (node tools/check.mjs)</div>;
  return (
    <div className="lv-graph-bars">
      {BUDGET_KEYS.map(({ k, label, unit }) => {
        const f = b.usage[k] / Math.max(1, b.budget[k]);
        const over = b.over.find((o) => o.k === k);
        const cls = over ? (over.accepted ? " lv-near" : " lv-over") : f > 0.8 ? " lv-near" : "";
        const v = (x: number) => (k === "tris" ? `${Math.round(x / 1000)}k` : `${x}${unit ? " " + unit : ""}`);
        return (
          <span key={k} className={"lv-graph-bar" + cls} title={`${label}: ${v(b.usage[k])} of ${v(b.budget[k])}${over?.accepted ? ` (over, accepted: ${over.accepted})` : over ? " (over its budget)" : ""}`}>
            <i style={{ ["--f" as string]: String(Math.min(1, f)) }} />
            <span>{label.split(" ")[0]}</span>
          </span>
        );
      })}
    </div>
  );
}

// ---- the panel
const ROW = 150, SK_W = 214, SK_H = 96, GUT = 70;
// (the right column is 300 px and shared with the other panels: the panel sums the links up and opens the graph in a
// dialog of its own)
function GraphPanel() {
  useStore();
  const { nodes, edges } = graph();
  const [show, setShow] = useState(false);
  const n = (s: string) => edges.filter((e) => e.state === s).length;
  const bad = n("bad"), test = n("test");
  return (
    <div className="lv-graph">
      <p className="lv-note">
        {nodes.length} levels, {edges.length} {edges.length === 1 ? "link" : "links"}
        {bad ? <span className="lv-err">, {bad} that can't stand</span> : ""}
        {test ? `, ${test} test (only with ?links=…)` : ""}.
      </p>
      <button onClick={() => setShow(true)}>Show the level graph</button>
      {show && <GraphView onClose={() => setShow(false)} />}
    </div>
  );
}
function GraphView({ onClose }: { onClose: () => void }) {
  const { nodes, edges } = graph();
  const [picked, setPicked] = useState<number | null>(null);
  const W = SK_W + GUT + 8;
  const H = nodes.length * ROW;
  const y = (i: number) => i * ROW + 22 + SK_H / 2;
  return (
    <div className="lv-modal" role="dialog" aria-label="The level graph" onKeyDown={(x) => x.key === "Escape" && picked === null && onClose()}>
      <div className="lv-modal-box lv-graph-box">
      <h2>Level graph</h2>
      <p className="lv-note">
        Each level and where its doorways lead (levels/index.json). Red: a link that can't stand; dashed amber: a test link
        (only with ?links=…, or hidden to hidden); green: plays. Click an arrow for both doorways.
      </p>
      <div className="lv-graph-area" style={{ height: H }}>
      <div className="lv-graph-nodes">
        {nodes.map((n, i) => (
          <div key={n.id} className={"lv-graph-node" + (n.open ? " lv-on" : "")} style={{ top: i * ROW }}>
            <div className="lv-graph-head-line">
              <b>{n.label}</b> <span className="lv-mono lv-dim">{n.id}</span>
              <span className="lv-graph-tag">{n.stage}</span>
              {n.hidden && <span className="lv-graph-tag">hidden</span>}
              {n.id === startLevelId() && <span className="lv-graph-tag">start</span>}
              {!n.open && n.level && <button className="lv-graph-open" onClick={() => L.openLevel(n.id)} title={`Open ${n.label} here`}>open</button>}
            </div>
            {n.level ? <Sketch level={n.level} w={SK_W} h={SK_H} mark={edges.filter((e) => e.from === i || e.to === i).flatMap((e) => [e.from === i ? parseRef(e.link.from)?.door : "", e.to === i ? parseRef(e.link.to)?.door : ""]).filter(Boolean) as string[]} /> : <div className="lv-err">no file</div>}
            <Bars id={n.id} />
          </div>
        ))}
      </div>
      <svg className="lv-graph-svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The level graph">
        <defs>
          {(["ok", "test", "bad"] as const).map((s) => (
            <marker key={s} id={`lv-arrow-${s}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L8,4 L0,8 z" className={`lv-graph-head lv-${s}`} />
            </marker>
          ))}
        </defs>
        {edges.map((e, k) => {
          const a = y(e.from) - 10, b = y(e.to) + 10, bend = SK_W + 16 + 14 * (k % 3) + Math.min(30, Math.abs(e.to - e.from) * 10);
          const d = e.from === e.to ? `M${SK_W},${a} C${bend + 20},${a - 30} ${bend + 20},${b + 30} ${SK_W},${b}` : `M${SK_W},${a} C${bend},${a} ${bend},${b} ${SK_W + 2},${b}`;
          return (
            <g key={k} className={`lv-graph-edge lv-${e.state}${picked === k ? " lv-picked" : ""}`} onClick={() => setPicked(k)} role="button" aria-label={`${e.link.from} to ${e.link.to}`}>
              <path className="lv-graph-hit" d={d} />
              <path className="lv-graph-line" d={d} markerEnd={`url(#lv-arrow-${e.state})`} />
            </g>
          );
        })}
      </svg>
      </div>
      <div className="lv-graph-actions">
        <button onClick={onClose} autoFocus>Close</button>
      </div>
      {picked !== null && edges[picked] && <EdgeDialog e={edges[picked]} nodes={nodes} onClose={() => setPicked(null)} />}
      </div>
    </div>
  );
}

// ---- both doorways side by side
const STAIR_KEYS = ["wall", "sill", "run", "rise", "steps", "ground"];
function DoorCard({ level, door, other, otherDoor }: { level: LevelFile | null; door: string; other: LevelFile | null; otherDoor: string }) {
  if (!level) return <div className="lv-graph-door-card"><p className="lv-err">No level here.</p></div>;
  const d = doorwayIn(level, door), o = outsideOf(level, door);
  const od = doorwayIn(other, otherDoor), oo = outsideOf(other, otherDoor);
  const differs = (a: unknown, b: unknown) => b !== undefined && JSON.stringify(a) !== JSON.stringify(b);
  return (
    <div className="lv-graph-door-card">
      <h3>{level.label} <span className="lv-mono lv-dim">{level.id}:{door}</span></h3>
      {d ? <Sketch level={level} w={260} h={200} focus={{ x: d.pos[0] + d.normal[0] * 2, z: d.pos[2] + d.normal[2] * 2, r: 7 }} mark={[door]} /> : <p className="lv-err">No doorway called "{door}" (a spot with pos, normal, width and height).</p>}
      {d && (
        <table className="lv-graph-facts">
          <tbody>
            <tr className={differs(d.width, od?.width) || differs(d.height, od?.height) ? "lv-diff" : ""}><th>doorway</th><td>{d.width} × {d.height} m</td></tr>
            <tr><th>at</th><td className="lv-mono">{d.pos.join(", ")} · facing {d.normal.join(", ")}</td></tr>
            {o ? STAIR_KEYS.map((k) => <tr key={k} className={differs(o.params[k], oo?.params[k]) ? "lv-diff" : ""}><th>stair {k}</th><td>{String(o.params[k] ?? "–")}</td></tr>) : <tr className="lv-diff"><th>outside</th><td>no stair outside it</td></tr>}
          </tbody>
        </table>
      )}
    </div>
  );
}
function EdgeDialog({ e, nodes, onClose }: { e: Edge; nodes: Node[]; onClose: () => void }) {
  const f = parseRef(e.link.from), t = parseRef(e.link.to);
  const from = nodes.find((n) => n.id === f?.level)?.level ?? null, to = nodes.find((n) => n.id === t?.level)?.level ?? null;
  const mismatch = e.findings.filter((x) => x.code === "doorway-mismatch");
  const open = L.S.level.id;
  // copy into the level open here: the other end's vestibule (its doorway's size and its stair's shape)
  const copyInto = (src: LevelFile | null, srcDoor: string, dstDoor: string) => {
    if (!src) return;
    L.edit((l) => {
      const n = copyVestibule(src, srcDoor, l, dstDoor);
      if (n) Object.assign(l, n);
    });
  };
  return (
    <div className="lv-modal" role="dialog" aria-label="A link's two doorways" onKeyDown={(x) => x.key === "Escape" && onClose()}>
      <div className="lv-modal-box lv-graph-dialog">
        <h2>{e.link.from} → {e.link.to}</h2>
        <p className="lv-note">
          {e.link.oneWay === false ? "Both ways." : "One way: back only until the slab behind you moves."}
          {e.link.flag ? ` A test link: the game follows it only with ?links=${e.link.flag} in its address.` : ""}
          {e.link.note ? ` ${e.link.note}` : ""}
        </p>
        <div className="lv-graph-pair">
          <DoorCard level={from} door={f?.door ?? ""} other={to} otherDoor={t?.door ?? ""} />
          <DoorCard level={to} door={t?.door ?? ""} other={from} otherDoor={f?.door ?? ""} />
        </div>
        {e.findings.length === 0 && <p className="lv-graph-good">The doorways match, and the link stands.</p>}
        {e.findings.map((x, i) => <p key={i} className={x.level === "error" ? "lv-err" : "lv-note"}>{x.message}</p>)}
        <div className="lv-graph-actions">
          {mismatch.length > 0 && open === t?.level && <button onClick={() => copyInto(from, f!.door, t!.door)}>Copy {f?.level}'s vestibule here</button>}
          {mismatch.length > 0 && open === f?.level && <button onClick={() => copyInto(to, t!.door, f!.door)}>Copy {t?.level}'s vestibule here</button>}
          {mismatch.length > 0 && open !== t?.level && open !== f?.level && <span className="lv-note">Open either level here to copy the other's vestibule into it.</span>}
          <button onClick={onClose} autoFocus>Close</button>
        </div>
      </div>
    </div>
  );
}

addPanel({ id: "graph", label: "Level graph", render: () => <GraphPanel />, open: false });

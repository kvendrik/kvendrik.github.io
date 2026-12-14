// The Levels page's review loop on screen (proposals.ts is its state): the bar's Pin, Proposals and "Copy for Claude"; the
// review panel under the inspector (a proposal's changes with ✓ and ✗, Try it, Accept all; the pins); and the ghosts
// and pins drawn on the plan (PlanReview, inside its SVG) and in the 3D view (ViewReview, inside its Canvas).
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three/webgpu";
import { CISTERN, CISTERN_ROOM, raycast } from "../29-portal/world";
import { CISTERN_VIEWS } from "../29-portal/cistern";
import { isBox, type BoxPiece, type V3 } from "../ours/level";
import { changesText, describe, levelRev, show, type Change, type ViewRef } from "./changes";
import * as Rv from "./proposals";
import { R } from "./proposals";
import * as L from "./store";
import { useStore } from "./ui";
import "./review.css";
// (Studio M7: the role menu, whole-level proposals, pins with their camera, the first-room guide)
import { camView, LevelProposalItems, LevelProposalPlan, LevelProposalSection, pinShot, RoleMenu } from "./reviewLevel";
import { GuideButton } from "./guide";

const say = (m: string) => ((L.S.message = m), L.emit());
function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const pinNo = (id: string) => /^pin-(\d+)$/.exec(id)?.[1] ?? id;

// ---- the bar: Pin, Proposals (n), Copy for Claude (and Export changes)
export function ReviewButtons() {
  useStore();
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!menu) return;
    const off = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setMenu(false);
    window.addEventListener("pointerdown", off);
    return () => window.removeEventListener("pointerdown", off);
  }, [menu]);
  const copy = () => {
    // (the studio) a level made here, not in the repo yet: the whole level, and how to add it
    if (L.isNewLevel()) {
      const t = Rv.newLevelText();
      const id = L.S.level.id;
      if (t.length > Rv.BIG) {
        download(`${id}.level.json`, L.text());
        return say(`A whole new level is a lot to paste: saved as ${id}.level.json instead; attach it in the chat (an agent adds it with tools/addLevel.ts)`);
      }
      const ok = () => (setCopied(true), window.setTimeout(() => setCopied(false), 1600));
      if (navigator.clipboard?.writeText) return void navigator.clipboard.writeText(t).then(ok, () => say("The browser kept the clipboard closed: use File → Export instead"));
      return say("No clipboard here: use File → Export instead");
    }
    const c = Rv.ownerChanges();
    if (!c.changes.length && !c.pins?.length && !Rv.briefOf().length) {
      const text = "Nothing to send yet: no changes since the shipped level, no open pins and no brief (the Plan panel)";
      const at = L.S.level;
      L.S.messageGone = { text, when: () => R.pins.length > 0 || L.S.level !== at || Rv.briefOf().length > 0 };
      return say(text);
    }
    const t = Rv.claudeText(c);
    if (t.length > Rv.BIG) {
      const name = Rv.fileName(c);
      download(name, changesText(c));
      return say(`That's a lot to paste (${c.changes.length} changes): saved as ${name} instead; attach it in the chat`);
    }
    const done = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t).then(done, () => say("The browser kept the clipboard closed: use Export changes instead"));
    else say("No clipboard here: use Export changes instead");
  };
  const n = R.repo.list.length + R.repo.levels.length;
  const here = R.open?.source.kind === "repo" ? R.open.source.n : "";
  return (
    <div className="lv-seg lv-review-bar">
      <button className={R.pinMode ? "lv-on" : ""} aria-pressed={R.pinMode} onClick={() => ((R.pinMode = !R.pinMode), L.emit())} title="Drop a note on a spot or a piece: click the plan or the view (Esc: cancel)">
        Pin
      </button>
      <div className="lv-menu-wrap" ref={box}>
        <button aria-expanded={menu} aria-haspopup="menu" onClick={() => (setMenu(!menu), R.repo.state === "none" && Rv.loadRepo())} title="The agents' proposals published with the site">
          Proposals{R.repo.state === "ok" ? ` (${n})` : ""} ▾
        </button>
        {menu && (
          <div className="lv-menu" role="menu">
            {R.repo.state === "loading" && <p className="lv-note">Looking…</p>}
            {R.repo.state === "none" && <p className="lv-note">None published here.</p>}
            {R.repo.state === "ok" && !n && !R.repo.levels.length && <p className="lv-note">None yet.</p>}
            {R.repo.list.map((p) => (
              <button key={p.n} role="menuitem" className={"lv-menu-item" + (here === p.n ? " lv-item-sel" : "")} onClick={() => (setMenu(false), Rv.openRepo(p.n))}>
                <span className="lv-menu-title">
                  <b>#{p.n}</b> {p.title ?? "(no title)"} <span className="lv-count">{p.count ?? ""}{p.count ? ` change${p.count === 1 ? "" : "s"}` : ""}</span>
                </span>
                {p.why && <span className="lv-note">{p.why}</span>}
              </button>
            ))}
            <LevelProposalItems close={() => setMenu(false)} />
            <p className="lv-note lv-menu-foot">One sent in chat: Paste it, or Import its file.</p>
          </div>
        )}
      </div>
      <RoleMenu />
      <button className="lv-primary" onClick={copy} title="Your changes since the shipped level and your open pins, as a short change list to paste into the chat (a file when it is big), with what you ask the agent to do and the level's brief">
        {copied ? "Copied" : "Copy for Claude"}
      </button>
      <button className="lv-small" onClick={() => { const c = Rv.ownerChanges(); download(Rv.fileName(c), changesText(c)); }} title="The same as a file (.changes.json)" aria-label="Export changes">
        ⤓
      </button>
      <GuideButton />
    </div>
  );
}

// ---- the review panel
function ChangeRow({ r }: { r: Rv.Row }) {
  const { ch, st, out } = r;
  const piece = ch.op === "set" ? ch.piece : ch.op === "add" ? ch.piece.id : ch.op === "remove" ? ch.piece : ch.on;
  const taken = ch.op === "comment" && Rv.commentState(ch);
  const state = out ? out : st.state === "applied" ? "accepted" : st.state === "conflict" ? "conflict" : taken ? "accepted" : "open";
  return (
    <li className={"lv-ch lv-ch-" + state}>
      <div className="lv-ch-line">
        <button className="lv-ch-what" onClick={() => piece && L.piece(piece) && L.select(piece)} title={piece ? `Pick ${piece}` : undefined}>
          <span className="lv-ch-id">{ch.id}</span> {describe(ch)}
        </button>
        <span className="lv-ch-act">
          {state === "open" && (
            <>
              <button className="lv-small lv-yes" onClick={() => Rv.accept(ch.id)} title={ch.op === "comment" ? "Keep: add it to the pins" : "Accept: apply it (undo takes it back)"} aria-label={`Accept ${ch.id}`}>✓</button>
              <button className="lv-small lv-no" onClick={() => Rv.reject(ch.id)} title="Drop it" aria-label={`Drop ${ch.id}`}>✗</button>
            </>
          )}
          {state === "conflict" && <button className="lv-small lv-no" onClick={() => Rv.reject(ch.id)} title="Drop it" aria-label={`Drop ${ch.id}`}>✗</button>}
          {state === "accepted" && <span className="lv-ch-tag">✓ accepted</span>}
          {state === "rejected" && <button className="lv-small" onClick={() => Rv.reject(ch.id)} title="Take the ✗ back">✗ dropped ↺</button>}
          {state === "variant" && <span className="lv-ch-tag">not in this variant</span>}
        </span>
      </div>
      {ch.why && <p className="lv-ch-why">{ch.why}</p>}
      {state === "conflict" && (
        <p className="lv-ch-conflict">
          Conflict: {st.why}.{ch.op === "set" && st.now !== undefined && ` Here: ${show(st.now)}; it expects ${show(ch.from)} → ${show(ch.to)}.`} Not applied.
        </p>
      )}
    </li>
  );
}
export function ReviewPanel({ onView }: { onView: (v: ViewRef) => void }) {
  useStore();
  const open = R.open;
  const rs = Rv.rows();
  const first = useRef<string>("");
  // a proposal that opens shows its first view
  useEffect(() => {
    const key = open ? JSON.stringify(open.source) + (open.list.title ?? "") : "";
    if (key && key !== first.current && open?.list.views?.length) onView(open.list.views[0]);
    first.current = key;
  });
  const left = rs.filter((r) => !r.out && (r.st.state === "pending" || (r.ch.op === "comment" && !Rv.commentState(r.ch)))).length;
  const conflicts = rs.filter((r) => !r.out && r.st.state === "conflict").length;
  const label = (v: ViewRef) => (typeof v === "string" ? CISTERN_VIEWS.find((x) => x.id === v)?.label ?? v : v.label);
  return (
    <section className={"lv-side lv-review" + (open || R.levelProp ? " lv-review-open" : "")} aria-label="Review">
      <LevelProposalSection onView={onView} />
      {open ? (
        <>
          <h2>
            Proposal {open.source.kind === "repo" ? `#${open.source.n}` : open.source.kind === "file" ? open.source.name : "(pasted)"}
            {open.list.by && <span className="lv-dim"> · by {open.list.by}</span>}
          </h2>
          {open.list.title && <p className="lv-rv-title">{open.list.title}</p>}
          {open.list.why && <p className="lv-why">{open.list.why}</p>}
          {!Rv.baseMatches() && <p className="lv-note">Made against rev {open.list.base}; this level is rev {levelRev(L.working())}. Each change is checked on its own: one that no longer fits is marked a conflict.</p>}
          {!!open.list.views?.length && (
            <div className="lv-row lv-rv-views">
              <span className="lv-dim">Look</span>
              {open.list.views.map((v) => <button key={typeof v === "string" ? v : v.id} className="lv-small" onClick={() => onView(v)}>{label(v)}</button>)}
            </div>
          )}
          {!!open.list.variants?.length && (
            <div className="lv-seg lv-rv-variants" role="group" aria-label="Variant">
              <button className={!R.variant ? "lv-on" : ""} aria-pressed={!R.variant} onClick={() => Rv.setVariant("")}>As written</button>
              {open.list.variants.map((v) => <button key={v.id} className={R.variant === v.id ? "lv-on" : ""} aria-pressed={R.variant === v.id} onClick={() => Rv.setVariant(v.id)} title={`Drops ${v.drop.join(", ")}`}>{v.id}: {v.label}</button>)}
            </div>
          )}
          <ul className="lv-chs">{rs.map((r) => <ChangeRow key={r.ch.id} r={r} />)}</ul>
          <div className="lv-row lv-rv-actions">
            <button className={L.trying() ? "lv-on" : ""} aria-pressed={L.trying()} onClick={() => Rv.tryIt(!L.trying())} title="See the level with the changes still open applied (not kept; any edit ends it)">
              Try it
            </button>
            <button className="lv-primary" disabled={!left} onClick={Rv.acceptAll} title="Accept every change still open (one undo step); conflicts stay">
              Accept all{left ? ` (${left})` : ""}
            </button>
            <button onClick={Rv.closeProposal} title="Close the proposal (what you accepted stays)">Close</button>
          </div>
          {conflicts > 0 && <p className="lv-note">{conflicts} conflict{conflicts === 1 ? "" : "s"}: never applied by Accept all. Ask the agent for a fresh list, or make the change by hand.</p>}
        </>
      ) : R.levelProp ? null : (
        <>
          <h2>Review</h2>
          <p className="lv-note">
            No proposal open. Proposals lists the agents' ones; Paste or Import opens one sent in chat. Copy for Claude sends your
            changes and pins.
          </p>
        </>
      )}
      <Pins onView={onView} />
    </section>
  );
}
function Pins({ onView }: { onView: (v: ViewRef) => void }) {
  const pins = R.pins;
  return (
    <>
      <h2 className="lv-rv-pins">
        Pins <span className="lv-count">{pins.filter((p) => !p.resolved).length || ""}</span>
      </h2>
      {R.pinMode && <p className="lv-note lv-rv-hint">Click a spot on the plan or in the view to drop a pin.</p>}
      {!pins.length && !R.pinMode && <p className="lv-note">Pin drops a note on a spot or a piece; open pins go with Copy for Claude.</p>}
      <ul className="lv-pins">
        {pins.map((p) => (
          <li key={p.id} className={"lv-pin" + (p.resolved ? " lv-pin-done" : "")}>
            <div className="lv-ch-line">
              <span className="lv-pin-no">{pinNo(p.id)}</span>
              {p.on ? <button className="lv-ch-what lv-mono" onClick={() => L.piece(p.on!) && L.select(p.on!)}>{p.on}</button> : <span className="lv-mono">{p.at.map(show).join(", ")}</span>}
              {p.by && p.by !== "owner" && <span className="lv-dim">by {p.by}</span>}
              <span className="lv-ch-act">
                {p.view && <button className="lv-small" onClick={() => onView(pinShot(p.id, p.view!))} title="Look from where the pin was dropped">Look</button>}
                <button className="lv-small" onClick={() => Rv.setPin(p.id, (q) => void (q.resolved = !q.resolved || undefined))}>{p.resolved ? "Reopen" : "Resolve"}</button>
                <button className="lv-small" onClick={() => Rv.removePin(p.id)} aria-label={`Delete pin ${pinNo(p.id)}`}>×</button>
              </span>
            </div>
            {R.editing === p.id ? (
              // (an input, not a textarea: the camera's fly keys leave inputs alone, so Space and WASD type)
              <input
                className="lv-pin-text"
                type="text"
                autoFocus
                placeholder="Your note (Enter to keep)"
                aria-label={`Pin ${pinNo(p.id)}'s note`}
                defaultValue={p.text}
                onBlur={(e) => { const t = e.target.value.trim(); R.editing = ""; t ? Rv.setPin(p.id, (q) => void (q.text = t)) : Rv.removePin(p.id); }}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
              />
            ) : (
              <p className="lv-pin-say" onDoubleClick={() => ((R.editing = p.id), L.emit())} title="Double-click to edit">{p.text}</p>
            )}
            {p.replies?.map((r, i) => <p key={i} className="lv-pin-reply"><span className="lv-dim">{r.by}:</span> {r.text}</p>)}
          </li>
        ))}
      </ul>
    </>
  );
}

// ---- the ghosts: what the open proposal would change (the changes still open), piece by piece
type Ghost = { id: string; kind: "add" | "remove" | "change"; was?: BoxPiece; now?: BoxPiece; labels: string[] };
function ghosts(): Ghost[] {
  if (!R.open) return [];
  const base = L.working(), after = Rv.proposed()!;
  const was = new Map(base.pieces.map((p) => [p.id, p])), now = new Map(after.pieces.map((p) => [p.id, p]));
  const out = new Map<string, Ghost>();
  const box = (p: unknown) => (p && isBox(p as BoxPiece) ? (p as BoxPiece) : undefined);
  for (const { ch, st, out: o } of Rv.rows()) {
    if (o || st.state !== "pending" || ch.op === "comment") continue;
    const id = ch.op === "add" ? ch.piece.id : ch.piece;
    if (!id) continue;
    const g = out.get(id) ?? { id, kind: ch.op === "add" ? "add" : ch.op === "remove" ? "remove" : "change", was: box(was.get(id)), now: box(now.get(id)), labels: [] };
    if (ch.op === "set") g.labels.push(shortSet(ch));
    out.set(id, g);
  }
  return [...out.values()];
}
const SHORT: Record<string, string> = { "max.1": "top", "min.1": "bottom" };
const shortSet = (ch: Extract<Change, { op: "set" }>) => `${SHORT[ch.path] ?? ch.path} ${show(ch.from)}→${show(ch.to)}`;

// On the plan (inside its SVG, in metres): added green, removed red, changed in the accent at the new place with a
// line from the old; pins as numbered dots. In pin mode a cover takes the click and drops a pin there.
export function PlanReview() {
  useStore();
  const gs = ghosts();
  const roof = CISTERN.roof - 0.1;
  const drop = (e: React.PointerEvent<SVGRectElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault(); // (no mousedown after it: it would take the focus from the new pin's note)
    const svg = e.currentTarget.ownerSVGElement!;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
    // the smallest box under the point (the one drawn on top), and its top
    let best = -1, area = Infinity;
    CISTERN_ROOM.boxes.forEach((b, i) => {
      if (b.min.y >= roof || p.x < b.min.x || p.x > b.max.x || p.y < b.min.z || p.y > b.max.z) return;
      const a = (b.max.x - b.min.x) * (b.max.z - b.min.z);
      if (a < area) (area = a), (best = i);
    });
    const b = CISTERN_ROOM.boxes[best];
    const at: V3 = [p.x, b ? b.max.y : CISTERN.walk, p.y];
    Rv.dropPin(at, best >= 0 ? L.ownerOf(best) : undefined, camView(at));
  };
  const rect = (p: BoxPiece, cls: string, key: string) => <rect key={key} className={cls} x={p.min[0]} y={p.min[2]} width={p.max[0] - p.min[0]} height={p.max[2] - p.min[2]} />;
  const mid = (p: BoxPiece): [number, number] => [(p.min[0] + p.max[0]) / 2, (p.min[2] + p.max[2]) / 2];
  return (
    <g className="lv-rv-plan">
      <LevelProposalPlan />
      {gs.map((g) => {
        const at = g.now ?? g.was;
        if (!at) return null;
        const [cx, cz] = mid(at);
        // labels clear of each other: an added piece's under it, a change's over it
        const ly = g.kind === "add" ? at.max[2] + 0.45 : at.min[2] - 0.45;
        return (
          <g key={g.id}>
            {g.kind === "add" && g.now && rect(g.now, "lv-gh-add", "a")}
            {g.kind === "remove" && g.was && rect(g.was, "lv-gh-remove", "r")}
            {g.kind === "change" && g.now && rect(g.now, "lv-gh-change", "c")}
            {g.kind === "change" && g.was && g.now && (mid(g.was)[0] !== cx || mid(g.was)[1] !== cz) && <line className="lv-gh-line" x1={mid(g.was)[0]} y1={mid(g.was)[1]} x2={cx} y2={cz} />}
            <text className={"lv-gh-label lv-gh-label-" + g.kind} x={cx} y={ly}>
              {g.kind === "add" ? `+ ${g.id}` : g.kind === "remove" ? `− ${g.id}` : `${g.id}: ${g.labels.join(", ")}`}
            </text>
          </g>
        );
      })}
      {R.pins.filter((p) => !p.resolved).map((p) => {
        const [x, , z] = Rv.pinAt(p);
        return (
          <g key={p.id} className="lv-pin-dot">
            <circle cx={x} cy={z} />
            <text x={x} y={z}>{pinNo(p.id)}</text>
            <title>{p.text}</title>
          </g>
        );
      })}
      {R.pinMode && <rect className="lv-pin-cover" x={-200} y={-200} width={400} height={400} onPointerDown={drop} />}
    </g>
  );
}

// ---- in the 3D view (inside the Canvas): the ghosts as outlines over everything, the pins as numbered markers
// (plain elements over the view, placed each frame), and in pin mode a click drops a pin where it lands.
const EDGES: [number, number][] = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
function edges(list: { min: V3; max: V3 }[]) {
  const pos: number[] = [];
  for (const { min, max } of list) {
    const c = (i: number): V3 => [i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]];
    for (const [a, b] of EDGES) pos.push(...c(a), ...c(b));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
function links(list: [V3, V3][]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(list.flat(2), 3));
  return g;
}
export function ViewReview() {
  useStore();
  const camera = useThree((s) => s.camera);
  const dom = useThree((s) => s.gl.domElement) as HTMLCanvasElement;
  const geo = useMemo(() => {
    const gs = ghosts();
    const of = (k: Ghost["kind"], at: "now" | "was") => gs.filter((g) => g.kind === k && g[at]).map((g) => g[at]!);
    const changed = gs.filter((g) => g.kind === "change" && g.was && g.now);
    const make = (l: { min: V3; max: V3 }[]) => (l.length ? edges(l) : null);
    const c = (p: BoxPiece): V3 => [(p.min[0] + p.max[0]) / 2, (p.min[1] + p.max[1]) / 2, (p.min[2] + p.max[2]) / 2];
    return { add: make(of("add", "now")), remove: make(of("remove", "was")), change: make(changed.map((g) => g.now!)), old: make(L.trying() ? changed.map((g) => g.was!) : []), link: changed.length ? links(changed.map((g) => [c(g.was!), c(g.now!)])) : null };
  }, [L.version()]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => Object.values(geo).forEach((g) => g?.dispose()), [geo]);
  const mats = useMemo(() => {
    const m = (c: string) => new THREE.LineBasicMaterial({ color: c, depthTest: false, transparent: true });
    return { add: m("#7fcf8f"), remove: m("#e0766a"), change: m("#f3b46b"), old: m("#8f8a80"), link: m("#f3b46b") };
  }, []);
  // pins: plain elements over the view
  const host = useMemo(() => {
    const d = document.createElement("div");
    d.className = "lv-pins3d";
    return d;
  }, []);
  useEffect(() => {
    (document.querySelector(".lv-3d") ?? document.body).appendChild(host);
    return () => host.remove();
  }, [host]);
  const pins = R.pins.filter((p) => !p.resolved);
  const key = pins.map((p) => p.id + ":" + p.text).join("|");
  useEffect(() => {
    host.replaceChildren(
      ...pins.map((p) => {
        const e = document.createElement("div");
        e.className = "lv-pin3d";
        e.dataset.id = p.id;
        e.textContent = pinNo(p.id);
        e.title = p.text;
        return e;
      })
    );
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const w = dom.clientWidth, h = dom.clientHeight;
    for (const el of Array.from(host.children) as HTMLElement[]) {
      const p = R.pins.find((x) => x.id === el.dataset.id);
      if (!p) continue;
      v.set(...Rv.pinAt(p)).project(camera);
      const off = v.z > 1 || v.z < -1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05;
      el.style.display = off ? "none" : "";
      if (!off) el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
    }
  });
  // pin mode: a click (not a drag) drops a pin where it lands
  useEffect(() => {
    let down: { x: number; y: number } | null = null;
    const ray = new THREE.Raycaster();
    const onDown = (e: PointerEvent) => (down = R.pinMode && e.button === 0 ? { x: e.clientX, y: e.clientY } : null);
    const onUp = (e: PointerEvent) => {
      if (!down || !R.pinMode || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
      down = null;
      const r = dom.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = raycast(ray.ray.origin, ray.ray.direction, 200);
      if (hit) Rv.dropPin([hit.point.x, hit.point.y, hit.point.z], L.ownerOf(hit.box), camView());
    };
    dom.addEventListener("pointerdown", onDown);
    dom.addEventListener("pointerup", onUp);
    return () => {
      dom.removeEventListener("pointerdown", onDown);
      dom.removeEventListener("pointerup", onUp);
    };
  }, [camera, dom]);
  return (
    <>
      {geo.add && <lineSegments geometry={geo.add} material={mats.add} renderOrder={12} />}
      {geo.remove && <lineSegments geometry={geo.remove} material={mats.remove} renderOrder={12} />}
      {geo.change && <lineSegments geometry={geo.change} material={mats.change} renderOrder={12} />}
      {geo.old && <lineSegments geometry={geo.old} material={mats.old} renderOrder={12} />}
      {geo.link && <lineSegments geometry={geo.link} material={mats.link} renderOrder={12} />}
    </>
  );
}

// Esc leaves pin mode. Script handle: window.__review (proposals.ts).
if (typeof window !== "undefined") {
  Object.assign(window as unknown as Record<string, unknown>, { __review: Rv });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && R.pinMode) (R.pinMode = false), L.emit();
  });
}

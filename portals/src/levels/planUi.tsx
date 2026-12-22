// The level's plan on the Levels page (Studio M7, LEVELS.md "The plan and intent checks"): a hook panel with the brief
// (the owner's two lines, which Copy for Claude sends with the role), the beats and the intended route (a line each,
// edited here like anything in the level: undone, kept, in the change lists), and the intent checks with whether each
// passes on the level as it stands (the solver's worker evaluates them on its solve: intent.ts).
import { useEffect, useState } from "react";
import type { LevelPlan } from "../ours/level";
import * as L from "./store";
import { addPanel } from "./hooks";
import { R as Rv } from "./proposals";
import { useStore } from "./ui";
import { useSolver } from "./checksUi";

type Lines = "brief" | "beats" | "intended";
const LABEL: Record<Lines, { label: string; hint: string }> = {
  brief: { label: "Brief", hint: "Two lines: what the level is, what it asks of the player" },
  beats: { label: "Beats", hint: "A line each: what happens, in order" },
  intended: { label: "Intended route", hint: "A line each: the steps and portal shots you mean" }
};
function setLines(k: Lines, text: string) {
  const lines = text.split("\n").map((s) => s.trim()).filter(Boolean);
  L.edit((l) => {
    const p: LevelPlan = { ...(l.plan ?? {}) };
    if (lines.length) p[k] = lines;
    else delete p[k];
    if (Object.keys(p).length) l.plan = p;
    else delete l.plan;
  }, "plan-" + k);
}
function LinesField({ k }: { k: Lines }) {
  const s = useStore();
  const now = (s.level.plan?.[k] ?? []).join("\n");
  const [text, setText] = useState(now);
  useEffect(() => setText(now), [now]);
  return (
    <label className="lv-plan-field">
      <span>{LABEL[k].label}</span>
      <textarea rows={k === "brief" ? 2 : 3} value={text} placeholder={LABEL[k].hint} aria-label={LABEL[k].label} onChange={(e) => setText(e.target.value)} onBlur={() => text !== now && setLines(k, text)} />
    </label>
  );
}
function PlanPanel() {
  const s = useStore();
  const sv = useSolver();
  const plan = s.level.plan;
  const intent = plan?.intent ?? [];
  const res = sv.intent ?? [];
  return (
    <div className="lv-plan">
      {!plan && <p className="lv-note">No plan yet. Write the brief (two lines), then Copy for Claude with “ask to: Build blockout”: the agent sends a plan and a blockout that passes it.</p>}
      <LinesField k="brief" />
      <LinesField k="beats" />
      <LinesField k="intended" />
      <h3>Intent checks {intent.length ? <span className="lv-count">{res.filter((r) => r.ok).length}/{intent.length}</span> : null}</h3>
      {!intent.length && <p className="lv-note">None: the agent writes them with the plan (“the exit needs a portal pair”, “the ledge only through a portal”); the solver checks them on every change.</p>}
      <ul className="lv-plan-intent">
        {intent.map((c) => {
          const r = res.find((x) => x.id === c.id);
          return (
            <li key={c.id} className={!r ? "" : r.ok ? "lv-good" : "lv-bad"}>
              <span className="lv-lp-tick">{!r ? "…" : r.ok ? "✓" : "✗"}</span> {c.text}
              {r && <span className="lv-dim"> ({r.detail})</span>}
              <button className="lv-small" aria-label={`Remove the intent check ${c.id}`} title="Take this check out of the plan" onClick={() => L.edit((l) => void (l.plan!.intent = l.plan!.intent!.filter((x) => x.id !== c.id)))}>×</button>
            </li>
          );
        })}
      </ul>
      {sv.running && <p className="lv-note">Solving…</p>}
    </div>
  );
}
// (open by itself when the agent is asked to build: the brief and beats are what that answer starts from)
addPanel({ id: "plan", label: "Plan", render: () => <PlanPanel />, open: () => Rv.role === "build" });

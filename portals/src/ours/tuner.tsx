// The workshop's sidebar: play the real game on the left and tune it on the right, as you go. Every control acts on
// the running game. The mixer, the music, the body and the choices are data files the game bundles (data/*.json;
// DATA.md): their controls are made from the files' schemas (shared/data/panel.tsx), what you change is an override
// kept in this browser and sent live to any other open page (shared/data/studio.ts), counted as unsaved, and Save
// writes it into the repo folder or makes a change list to send (shared/data/save.ts). "Copy settings" still copies the
// old short block. The controls are DialKit's (dial.tsx); the layout, search and sections are ours.
import "dialkit/vanilla/styles.css";
import "./tuner.css";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { DialButtons, DialSegmented, DialToggle } from "./dial";
import { mix, MIX_GROUPS } from "./mix";
import { ambience, MUSIC_LAYERS, MUSIC_PIECES, musicLayers } from "./music";
import { MUSIC } from "./music.data";
import { BODY } from "./bodyFeel.data";
import { CHOICES, type PowerMoment } from "./choices.data";
import { devHold, handsCtl, storyCtl } from "./handsRig";
import { studio } from "../shared/data/studio";
import { DataControl, DataControls, changedIn, useStudio } from "../shared/data/panel";
import { FolderLine, SaveShown, useSave } from "../shared/data/saveUi";
import { fieldAt } from "../shared/data/schema";
import { tableById } from "../shared/data/table";
import { skipIntro } from "./intro";
import { land, portalSound, step, stoneDoor } from "../29-portal/sound";
import { playCistern, playStairhall } from "../29-portal/index";
import { CISTERN } from "../29-portal/world";
import { WsNav } from "./wsNav";
import { PerfMeter } from "./perfMeter";

// ---- what is remembered (workshop only) ------------------------------------------------------------------------------
const load = <T,>(key: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
};
const save = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* not remembered */
  }
};

// The workshop's tables: its sections edit these (through the studio's override layer), and nothing else.
const OWNS = ["mix", "music", "body", "choices"];
const useTuned = useStudio;
const base = (table: string, path: string) => studio.baseAt(table, path);
// Before the studio's store (6 Dec), each setting had its own key in this browser: taken over once, as unsaved changes.
function takeOldSettings() {
  try {
    if (localStorage.getItem("portals-studio") !== null) return;
    const old = (k: string) => {
      const v = localStorage.getItem(k);
      return v === null ? undefined : JSON.parse(v);
    };
    const sets: Record<string, Record<string, unknown>> = {};
    const put = (t: string, path: string, v: unknown) => {
      if (v !== undefined && JSON.stringify(v) !== JSON.stringify(base(t, path))) (sets[t] ??= {})[path] = v;
    };
    const m = old("portal-mix") as Record<string, number> | undefined;
    for (const g of MIX_GROUPS) if (typeof m?.[g.id] === "number") put("mix", g.id, Math.max(0, Math.min(2, m[g.id])));
    put("music", "piece", MUSIC_PIECES.some((p) => p.id === old("tw-piece")) ? old("tw-piece") : undefined);
    const l = old("tw-layers") as Record<string, number> | undefined;
    for (const k of MUSIC_LAYERS) if (typeof l?.[k] === "number") put("music", "layers." + k, l[k]);
    const f = old("portal.bodyFeel") as { bob?: boolean; breath?: boolean; strength?: number } | undefined;
    if (f) for (const k of ["bob", "breath", "strength"] as const) put("body", k, f[k]);
    const ps = localStorage.getItem("power-sound");
    put("choices", "powerSound", ps === "A" || ps === "B" ? ps : undefined);
    const mo = old("tw-moment");
    put("choices", "powerMoment", mo === "discover" || mo === "A" || mo === "B" ? mo : undefined);
    if (Object.keys(sets).length) localStorage.setItem("portals-studio", JSON.stringify({ v: 1, tables: Object.fromEntries(Object.entries(sets).map(([t, set]) => [t, { set }])) }));
  } catch {
    /* nothing to take over */
  }
}

// ---- the defaults, what changed, the block to copy ----------------------------------------------------------------
const pct = (v: number) => `${Math.round(v * 100)}%`;
const pieceName = (id: string) => MUSIC_PIECES.find((p) => p.id === id)?.name ?? id;
const MOMENT_NAMES: Record<PowerMoment, string> = { discover: "Finding the power", A: "What is this? A (quiet wonder)", B: "What is this? B (the pull)" };
function changes() {
  const out: { group: string; items: string[] }[] = [];
  const add = (group: string, items: string[]) => items.length && out.push({ group, items });
  add("Mixer", MIX_GROUPS.filter((g) => mix.get(g.id) !== base("mix", g.id)).map((g) => `${g.label} ${pct(mix.get(g.id))}`));
  const M = MUSIC.live, B = BODY.live, C = CHOICES.live;
  add("Music", [
    ...(M.piece !== base("music", "piece") ? [`piece ${pieceName(M.piece)}`] : []),
    ...MUSIC_LAYERS.filter((l) => M.layers[l] !== base("music", "layers." + l)).map((l) => `${l} ${pct(M.layers[l])}`)
  ]);
  add("Body", [
    ...(B.bob !== base("body", "bob") ? [B.bob ? "head bob on" : "head bob off"] : []),
    ...(B.breath !== base("body", "breath") ? [B.breath ? "breathing on" : "breathing off"] : []),
    ...(B.strength !== base("body", "strength") ? [`bob strength ${B.strength.toFixed(2)}×`] : [])
  ]);
  add("Choices", [
    ...(C.powerSound !== base("choices", "powerSound") ? [`power sound ${C.powerSound === "B" ? "B (Fire)" : "A (Light)"}`] : []),
    ...(C.powerMoment !== base("choices", "powerMoment") ? [`power moment: ${MOMENT_NAMES[C.powerMoment]}`] : [])
  ]);
  return out;
}
const changedCount = () => changes().reduce((n, g) => n + g.items.length, 0);
export function settingsText() {
  const c = changes();
  const n = c.reduce((k, g) => k + g.items.length, 0);
  if (!n) return "Portal workshop settings: all at their defaults.";
  return [`Portal workshop settings (${n} changed from the defaults)`, ...c.map((g) => `${g.group}: ${g.items.join(", ")}`)].join("\n");
}
function resetAll() {
  studio.reset();
}
// A change in words, for the change list ("Workshop › Mixer › Footsteps: 100% → 80%").
function why(table: string, path: string, from: unknown, to: unknown) {
  const t = tableById(table), f = t && fieldAt(t.schema, path);
  if (!t || !f) return undefined;
  const show = (v: unknown) => {
    if (f.type === "number" && typeof v === "number") return `${Math.round(v * (f.show?.scale ?? 1) * 1000) / 1000}${f.show?.unit ?? f.unit ?? ""}`;
    if (f.type === "enum") return f.options.find((o) => o.value === v)?.label ?? String(v);
    if (f.type === "boolean") return v ? "on" : "off";
    return JSON.stringify(v);
  };
  return `Workshop › ${t.label} › ${f.label ?? path}: ${show(from)} → ${show(to)}`;
}

// ---- the story's jumps (cistern) ----------------------------------------------------------------------------------
type PortalState = {
  state: { feet: { x: number; y: number; z: number }; vel: { set(x: number, y: number, z: number): void }; yaw: number; pitch: number };
  portals: { state: string; pos: { x: number; y: number; z: number } }[];
};
const game = () => (window as unknown as { __portalState?: PortalState }).__portalState;
const room = playStairhall() ? "stairhall" : playCistern() ? "cistern" : "hall";
const into = () => {
  skipIntro(); // the loader's "Click to play" and the opening, done with
};
function goToPower() {
  storyCtl.restart(); // the lure back on the floor, you at the start
  window.setTimeout(() => {
    into();
    const g = game();
    const lure = g?.portals[0];
    if (!g || !lure || lure.state !== "locked") return;
    const { state } = g;
    const dx = state.feet.x - lure.pos.x, dz = state.feet.z - lure.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    // just inside the 3.5 m at which it lets go, facing it
    state.feet.x = lure.pos.x + (dx / d) * 3.4;
    state.feet.z = lure.pos.z + (dz / d) * 3.4;
    state.vel.set(0, 0, 0);
    state.yaw = Math.atan2(dx, dz);
    state.pitch = -0.3;
  }, 400);
}
function goToDoor() {
  into();
  if (storyCtl.phase() !== "free") storyCtl.skip();
  const g = game();
  const exit = (CISTERN as unknown as { exit?: { pos: [number, number, number]; normal: [number, number, number] } }).exit;
  if (!g || !exit) return;
  const n = Math.hypot(exit.normal[0], exit.normal[2]) || 1;
  const ox = exit.normal[0] / n, oz = exit.normal[2] / n;
  const { state } = g;
  // on the gallery, 2.4 m back from the doorway out, facing it: a few steps (W) and you are through
  state.feet.x = exit.pos[0] - ox * 2.4;
  state.feet.y = exit.pos[1] + 0.05;
  state.feet.z = exit.pos[2] - oz * 2.4;
  state.vel.set(0, 0, 0);
  state.yaw = Math.atan2(-ox, -oz);
  state.pitch = 0;
}
const goRoom = (r: string) => {
  if (r === room) return;
  location.hash = r === "cistern" ? "" : r;
  location.reload();
};

// ---- gestures and single sounds -------------------------------------------------------------------------------------
const GESTURES: { label: string; onClick: () => void }[] = [
  { label: "Finding the power", onClick: () => handsCtl.playDiscover() },
  { label: "First portal: “Oh”", onClick: () => handsCtl.playMarvel(true) },
  { label: "What is this? A", onClick: () => handsCtl.playWhatIs("A") },
  { label: "What is this? B", onClick: () => handsCtl.playWhatIs("B") },
  { label: "Call one up", onClick: () => { handsCtl.trigger("summon"); portalSound.summon(0); } },
  { label: "Place a portal", onClick: () => handsCtl.trigger("place", { onPeak: () => portalSound.throw(0, 6) }) },
  { label: "Take portals away", onClick: () => { handsCtl.trigger("summon"); portalSound.close(0); } },
  { label: "Peel one off", onClick: () => { handsCtl.trigger("peel"); portalSound.peel(0); } },
  { label: "Jump", onClick: () => handsCtl.trigger("jump") },
  { label: "Land", onClick: () => { handsCtl.trigger("land"); land(1, 0); } },
  { label: "Through a portal", onClick: () => { handsCtl.trigger("through"); portalSound.through(); } }
];
const SOUNDS: { label: string; onClick: () => void }[] = [
  { label: "Summon", onClick: () => portalSound.summon(0) },
  { label: "Throw", onClick: () => portalSound.throw(0, 6) },
  { label: "Land", onClick: () => portalSound.land(0, 1) },
  { label: "Link", onClick: () => portalSound.link() },
  { label: "Through", onClick: () => portalSound.through() },
  { label: "Peel", onClick: () => portalSound.peel(0) },
  { label: "Resize", onClick: () => portalSound.resize(2.2, 0) },
  { label: "Close", onClick: () => portalSound.close(0) },
  { label: "Fizzle", onClick: () => portalSound.fizzle() },
  { label: "Step, dry", onClick: () => step(1, 0) },
  { label: "Step, puddle", onClick: () => step(1, 1) },
  { label: "Landing", onClick: () => land(1, 0) },
  { label: "Door opens", onClick: () => stoneDoor(true) },
  { label: "Door shuts", onClick: () => stoneDoor(false) }
];
// Recordings that were candidates (Freesound, CC0), to hear on their own.
const SAMPLES = [
  { file: "sounds/hum.mp3", label: "Magic portal hum", note: "in use: the open portal" },
  { file: "sounds/whoosh.mp3", label: "Sub drop", note: "in use: walking through" },
  { file: "sounds/cand/hum_b.mp3", label: "Forcefield hum 2", note: "candidate hum" },
  { file: "sounds/cand/whoosh_a.mp3", label: "Sliding trailer whoosh", note: "candidate throw" },
  { file: "sounds/cand/teleport.mp3", label: "Teleport", note: "candidate walk-through" },
  { file: "sounds/cand/fire_whoosh.mp3", label: "Basic fire whoosh", note: "candidate ember throw" },
  { file: "sounds/cand/chime.mp3", label: "Shine chime", note: "candidate: finding the power" },
  { file: "sounds/cand/roomtone.mp3", label: "Big hall room tone", note: "candidate ambience bed" }
];
let sample: HTMLAudioElement | null = null;
const playSample = (file: string) => {
  sample?.pause();
  sample = new Audio(file);
  sample.volume = 0.7;
  sample.play().catch(() => undefined);
};

// ---- layout pieces --------------------------------------------------------------------------------------------------
const SHUT_KEY = "tw-shut";
const shut: Record<string, boolean> = load(SHUT_KEY, { Sounds: true, Gestures: true });
function Section({ title, meta, hot, children }: { title: string; meta?: string; hot?: boolean; children: ReactNode }) {
  return (
    <details
      className="tw-section"
      open={!shut[title]}
      onToggle={(e) => {
        const d = e.currentTarget;
        if (d.dataset.searching) return;
        shut[title] = !d.open;
        save(SHUT_KEY, shut);
      }}
    >
      <summary>
        <span className="tw-section-title">{title}</span>
        <span className={hot ? "tw-section-meta tw-section-meta-on" : "tw-section-meta"}>{meta}</span>
      </summary>
      <div className="tw-section-body">{children}</div>
    </details>
  );
}
const Row = ({ children, label }: { children: ReactNode; label?: string }) => (
  <div className="tw-row">
    {label ? <div className="tw-label">{label}</div> : null}
    {children}
  </div>
);
const Note = ({ children }: { children: ReactNode }) => <p className="tw-note">{children}</p>;

// ---- the sections ---------------------------------------------------------------------------------------------------
function PlaySection() {
  const [holding, setHolding] = useState(false);
  const [phase, setPhase] = useState(storyCtl.phase());
  useEffect(() => {
    const id = window.setInterval(() => setPhase(storyCtl.phase()), 500);
    return () => window.clearInterval(id);
  }, []);
  const cistern = room === "cistern";
  const story = phase === "free" ? "Portals are yours" : phase === "seek" ? "The lure" : phase === "vanish" || phase === "discover" ? "Finding the power" : phase;
  return (
    <Section title="Play" meta={story}>
      <Row label="Room">
        <DialSegmented
          options={[
            { value: "cistern", label: "Cistern" },
            { value: "stairhall", label: "Stair hall" },
            { value: "hall", label: "Hall" }
          ]}
          value={room}
          onChange={goRoom}
        />
      </Row>
      <Row label="Story">
        <DialButtons
          buttons={[
            { label: "Start over", onClick: () => location.reload() },
            { label: "Skip the intro", onClick: () => { into(); storyCtl.skip(); } },
            ...(cistern ? [{ label: "Go to the power", onClick: goToPower }, { label: "Go to the door", onClick: goToDoor }] : [])
          ]}
        />
      </Row>
      <DialToggle label="Holding a portal (hands)" checked={holding} onChange={(v) => { devHold.on = v; setHolding(v); }} />
      <Note>Click the game to play. Esc gives you the cursor back for the sidebar.</Note>
    </Section>
  );
}

function MixerSection() {
  useTuned();
  const moved = mix.changed().length;
  return (
    <Section title="Mixer" meta={moved ? `${moved} changed` : "100% as designed"} hot={!!moved}>
      <DataControls table="mix" />
      <Note>Drag a bar, or click its value to type one. The hairline marks 100%.</Note>
    </Section>
  );
}

function MusicSection() {
  useTuned();
  const [on, setOn] = useState(true);
  const piece = MUSIC_PIECES.find((p) => p.id === MUSIC.live.piece);
  return (
    <Section title="Music" meta={pieceName(MUSIC.live.piece)} hot={!!changedIn("music")}>
      <DataControl table="music" path="piece" />
      {piece?.note ? <Note>{piece.note}</Note> : null}
      <DialButtons
        buttons={[
          {
            label: on ? "Stop the music" : "Play the music",
            onClick: () => {
              if (on) ambience.stop();
              else {
                ambience.start();
                window.setTimeout(() => musicLayers.apply(), 50);
              }
              setOn(!on);
            }
          }
        ]}
      />
      <DataControl table="mix" path="music" label="Volume" />
      <DataControls table="music" path="layers" />
      <Note>Switching pieces crossfades over five seconds. The volume is the mixer’s Music slider.</Note>
    </Section>
  );
}

function BodySection() {
  useTuned();
  const n = changedIn("body");
  return (
    <Section title="Body" meta={n ? "Changed" : "As designed"} hot={!!n}>
      <DataControls table="body" />
    </Section>
  );
}

function ChoicesSection() {
  useTuned();
  const C = CHOICES.live;
  return (
    <Section title="Choices" meta={`Sound ${C.powerSound} · ${C.powerMoment === "discover" ? "Finding" : "Moment " + C.powerMoment}`} hot={!!changedIn("choices")}>
      <DataControls table="choices" />
      <Note>Finding: the grunts and the burst, as the game plays it. A and B: “What is this?”, said in quiet wonder or as the pull. Heard the next time the power is found (Play › Go to the power).</Note>
    </Section>
  );
}

function SoundsSection() {
  return (
    <Section title="Sounds" meta="One at a time">
      <DialButtons buttons={SOUNDS} />
      <div className="tw-label tw-label-gap">Recordings</div>
      <ul className="tw-list">
        {SAMPLES.map((s) => (
          <li key={s.file}>
            <button className="tw-play" onClick={() => playSample(s.file)} aria-label={`Play ${s.label}`}>
              Play
            </button>
            <span>
              <b>{s.label}</b> <span className="tw-dim">{s.note}</span>
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

// ---- the sidebar ------------------------------------------------------------------------------------------------------
const OPEN_KEY = "tw-open";
function Tuner() {
  useTuned();
  const [open, setOpenState] = useState(load(OPEN_KEY, true));
  const setOpen = (v: boolean) => {
    setOpenState(v);
    save(OPEN_KEY, v);
  };
  useEffect(() => {
    document.body.classList.toggle("tw-open", open);
  }, [open]);
  const [copied, setCopied] = useState<string | null>(null);
  const copy = () => {
    const text = settingsText();
    setCopied(text);
    const done = () => window.setTimeout(() => setCopied((c) => (c === text ? null : c)), 6000);
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, done);
    else done();
    (window as unknown as { __copiedSettings: string }).__copiedSettings = text; // for checks (tools/)
  };
  const saver = useSave(why);
  // search: sections that don't mention it hide, those that do open (and close again after), rows that don't, dim
  const [query, setQuery] = useState("");
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = body.current;
    if (!root) return;
    const q = query.trim().toLowerCase();
    root.querySelectorAll<HTMLDetailsElement>("details.tw-section").forEach((d) => {
      const set = (o: boolean) => {
        if (d.open === o) return;
        d.dataset.searching = "1";
        d.open = o;
        window.setTimeout(() => delete d.dataset.searching, 0);
      };
      const rows = d.querySelectorAll<HTMLElement>(".tw-section-body > *");
      if (!q) {
        d.hidden = false;
        rows.forEach((r) => r.classList.remove("tw-miss"));
        if (d.dataset.was !== undefined) set(d.dataset.was === "1");
        delete d.dataset.was;
        return;
      }
      const titleHit = (d.querySelector(".tw-section-title")?.textContent ?? "").toLowerCase().includes(q);
      let hits = 0;
      rows.forEach((r) => {
        const hit = titleHit || (r.textContent ?? "").toLowerCase().includes(q);
        r.classList.toggle("tw-miss", !hit);
        if (hit) hits++;
      });
      d.hidden = hits === 0;
      if (hits && d.dataset.was === undefined) d.dataset.was = d.open ? "1" : "0";
      if (hits) set(true);
    });
  }, [query]);
  const n = saver.n;
  // nothing done in here reaches the game: no portal thrown, no cursor captured, no key walking him; a pointer let go
  // leaves the focus behind, so the game's keys work again at once
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  const letGo = () => {
    const a = document.activeElement as HTMLElement | null;
    if (a && a !== document.body && a.tagName !== "INPUT" && a.tagName !== "TEXTAREA" && aside.current?.contains(a)) a.blur();
  };
  const aside = useRef<HTMLElement>(null);
  if (!open)
    return (
      <aside className="tw tw-closed" onPointerDown={stop}>
        <button className="tw-tab" onClick={() => setOpen(true)} aria-label="Open the workshop sidebar">
          Workshop
        </button>
      </aside>
    );
  return (
    <aside className="tw dialkit-root" data-theme="dark" ref={aside} onPointerDown={stop} onPointerUp={letGo} onWheel={stop} onContextMenu={stop} onKeyDown={stop}>
      <header className="tw-head">
        {/* the workshop's other pages (the timeline, the models): plain links, what is tuned here is remembered */}
        <WsNav here="workshop" />
        <div className="tw-title-row">
          <h1 className="tw-title">Workshop</h1>
          <button className="tw-icon" onClick={() => setOpen(false)} aria-label="Fold the sidebar away" title="Fold away">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        <div className="tw-copy-row">
          {/* Save: into the repo folder, or a change list to send (shared/data/saveUi.tsx) */}
          <button className="tw-primary tw-save" onClick={() => void saver.save()}>
            {saver.label ?? "Save"}
          </button>
          {/* a status, not a button; "Reset all" only once there is something to put back */}
          <span className={n ? "tw-count tw-count-on" : "tw-count"} aria-live="polite">{n ? `${n} unsaved` : "Nothing changed"}</span>
          {changedCount() ? (
            // an icon (with its name for screen readers and as a tooltip), so the row fits "12 unsaved" at any width
            <button className="tw-quiet tw-reset" onClick={resetAll} title="Reset all" aria-label="Reset all">
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M3.5 8a4.5 4.5 0 1 0 1.32-3.18M3.5 2.5v2.75h2.75" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="tw-sr">Reset all</span>
            </button>
          ) : null}
        </div>
        <div className="tw-save-line">
          <FolderLine onExport={saver.exportList} />
          {/* the old block (kept until the change lists have proven themselves) */}
          <button className="tw-link tw-copy-old" onClick={copy} title="The short block of what changed, as before">
            {copied ? "Copied" : "Copy settings"}
          </button>
        </div>
        <SaveShown shown={saver.shown} hide={saver.hide} name="workshop" />
        {copied ? (
          <pre className="tw-copied" aria-live="polite">
            {copied}
          </pre>
        ) : null}
        {/* Port (perf): the frame meter and the trace recorder (perfMeter.tsx) */}
        <PerfMeter settings={settingsText} />
        <input className="tw-search" type="search" placeholder="Search" aria-label="Search the controls" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setQuery("")} />
      </header>
      <div className="tw-body" ref={body}>
        <PlaySection />
        <MixerSection />
        <MusicSection />
        <BodySection />
        <ChoicesSection />
        <Section title="Gestures" meta="On the running game">
          <DialButtons buttons={GESTURES} />
        </Section>
        <SoundsSection />
      </div>
    </aside>
  );
}

export function mountTuner() {
  // the workshop edits its tables: their overrides back from this browser, and live to and from the other open pages
  takeOldSettings();
  studio.join("workshop", { owns: OWNS });
  // the layers again once the music has started (the first press)
  const once = () => window.setTimeout(() => musicLayers.apply(), 100);
  window.addEventListener("pointerdown", once, { once: true, capture: true });
  window.addEventListener("keydown", once, { once: true, capture: true });
  const host = document.createElement("div");
  host.id = "tuner";
  document.body.appendChild(host);
  createRoot(host).render(
    <Tuner />
  );
  (window as unknown as { __tuner: unknown }).__tuner = { settingsText, resetAll, changedCount, unsaved: () => studio.count() };
}

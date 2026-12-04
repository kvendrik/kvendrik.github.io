// The workshop's sidebar: play the real game on the left and tune it on the right, as you go. Every control acts on
// the running game; what you change is remembered in this browser (the workshop only: the public game plays as
// designed), counted, and copied as one short block with "Copy settings", to paste back to us.
// The controls are DialKit's (dial.tsx); the layout, search, sections and copying are ours.
import "dialkit/vanilla/styles.css";
import "./tuner.css";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { DialButtons, DialSegmented, DialSlider, DialToggle } from "./dial";
import { mix, MIX_GROUPS } from "./mix";
import { ambience, DEFAULT_PIECE, MUSIC_LAYERS, MUSIC_PIECES, musicLayers } from "./music";
import { feelSettings } from "./bodyFeel";
import { devHold, handsCtl, powerSound, storyCtl } from "./handsRig";
import { skipIntro } from "./intro";
import { land, portalSound, step, stoneDoor } from "../29-portal/sound";
import { playCistern, playStairhall } from "../29-portal/index";
import { CISTERN } from "../29-portal/world";
import { ModelViewer, ModelViewerControls, ViewerPause } from "./modelViewer";
import { setCanvasSlot } from "./slot";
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

// One store for the settings that aren't the mixer's or the body's own: the music and the A/B choices.
type Moment = "discover" | "A" | "B";
const tuned = {
  piece: load<string>("tw-piece", DEFAULT_PIECE),
  layers: load<Record<string, number>>("tw-layers", {}),
  moment: load<Moment>("tw-moment", "discover"),
  musicOn: true
};
const listeners = new Set<() => void>();
let version = 0;
const changedNow = () => {
  version++;
  for (const l of listeners) l();
};
const useTuned = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => version
  );
mix.subscribe(changedNow);
feelSettings.listeners.add(changedNow);

const setPiece = (id: string) => {
  tuned.piece = id;
  save("tw-piece", id);
  ambience.setPiece(id);
  window.setTimeout(() => musicLayers.apply(), 50);
  changedNow();
};
const setLayer = (name: string, v: number) => {
  tuned.layers[name] = v;
  save("tw-layers", tuned.layers);
  musicLayers.set(name, v);
  changedNow();
};
const setMoment = (m: Moment) => {
  tuned.moment = m;
  save("tw-moment", m);
  changedNow();
};
const setPower = (v: "A" | "B") => {
  powerSound.set(v);
  changedNow();
};

// The moment the power is found plays the chosen one: the game's "Finding the power", or one of the two quieter
// "What is this?" options (the game itself always plays the first).
{
  const designed = handsCtl.playDiscover.bind(handsCtl);
  handsCtl.playDiscover = ((alongside?: () => void, d = true, recorded = true) =>
    tuned.moment === "discover" ? designed(alongside, d, recorded) : handsCtl.playWhatIs(tuned.moment)) as typeof handsCtl.playDiscover;
}

// ---- the defaults, what changed, the block to copy ----------------------------------------------------------------
const pct = (v: number) => `${Math.round(v * 100)}%`;
const pieceName = (id: string) => MUSIC_PIECES.find((p) => p.id === id)?.name ?? id;
// the short name, for a segment a third of the sidebar wide: "Hall", "Cistern", "Shrine"
const pieceShort = (name: string) => name.replace(/^(The|Sunken) /, "");
const MOMENT_NAMES: Record<Moment, string> = { discover: "Finding the power", A: "What is this? A (quiet wonder)", B: "What is this? B (the pull)" };
function changes() {
  const out: { group: string; items: string[] }[] = [];
  const add = (group: string, items: string[]) => items.length && out.push({ group, items });
  add("Mixer", MIX_GROUPS.filter((g) => mix.get(g.id) !== 1).map((g) => `${g.label} ${pct(mix.get(g.id))}`));
  add("Music", [
    ...(tuned.piece !== DEFAULT_PIECE ? [`piece ${pieceName(tuned.piece)}`] : []),
    ...MUSIC_LAYERS.filter((l) => (tuned.layers[l] ?? 1) !== 1).map((l) => `${l} ${pct(tuned.layers[l])}`)
  ]);
  add("Body", [
    ...(!feelSettings.bob ? ["head bob off"] : []),
    ...(!feelSettings.breath ? ["breathing off"] : []),
    ...(feelSettings.strength !== 1 ? [`bob strength ${feelSettings.strength.toFixed(2)}×`] : [])
  ]);
  add("Choices", [
    ...(powerSound.get() !== "A" ? ["power sound B (Fire)"] : []),
    ...(tuned.moment !== "discover" ? [`power moment: ${MOMENT_NAMES[tuned.moment]}`] : [])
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
  mix.reset();
  tuned.layers = {};
  save("tw-layers", {});
  for (const l of MUSIC_LAYERS) musicLayers.set(l, 1);
  if (tuned.piece !== DEFAULT_PIECE) setPiece(DEFAULT_PIECE);
  feelSettings.set({ bob: true, breath: true, strength: 1 });
  powerSound.set("A");
  setMoment("discover");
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
const shut: Record<string, boolean> = load(SHUT_KEY, { Sounds: true, Gestures: true, Models: true });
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
// The animation timeline (src/timeline), its own page in the folder beside this one (workshop/timeline/). From the
// page's own address, not <base> (which points the published workshop at the shared assets a folder up).
const TIMELINE_HREF = (() => {
  const path = location.pathname.endsWith("/") || /\.[a-z0-9]+$/i.test(location.pathname) ? location.pathname.replace(/[^/]*$/, "") : location.pathname + "/";
  return new URL(path + "timeline/", location.origin).href;
})();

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
      <Note>
        To retime the portal's open and close frame by frame: the <a className="tw-link" href={TIMELINE_HREF}>animation timeline</a>.
      </Note>
    </Section>
  );
}

function MixerSection() {
  useTuned();
  const moved = mix.changed().length;
  return (
    <Section title="Mixer" meta={moved ? `${moved} changed` : "100% as designed"} hot={!!moved}>
      {MIX_GROUPS.map((g) => (
        <DialSlider key={g.id} label={g.label} value={Math.round(mix.get(g.id) * 100)} min={0} max={200} step={5} unit="%" mark={100} changed={mix.get(g.id) !== 1} onChange={(v) => mix.set(g.id, v / 100)} />
      ))}
      <Note>Drag a bar, or click its value to type one. The hairline marks 100%.</Note>
    </Section>
  );
}

function MusicSection() {
  useTuned();
  const [on, setOn] = useState(true);
  const piece = MUSIC_PIECES.find((p) => p.id === tuned.piece);
  return (
    <Section title="Music" meta={pieceName(tuned.piece)} hot={tuned.piece !== DEFAULT_PIECE || MUSIC_LAYERS.some((l) => (tuned.layers[l] ?? 1) !== 1)}>
      <Row label="Piece the game plays">
        <DialSegmented options={MUSIC_PIECES.map((p) => ({ value: p.id, label: pieceShort(p.name) }))} value={tuned.piece} onChange={setPiece} />
      </Row>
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
      <DialSlider label="Volume" value={Math.round(mix.get("music") * 100)} min={0} max={200} step={5} unit="%" mark={100} changed={mix.get("music") !== 1} onChange={(v) => mix.set("music", v / 100)} />
      {MUSIC_LAYERS.map((l) => (
        <DialSlider key={l} label={l[0].toUpperCase() + l.slice(1)} value={Math.round((tuned.layers[l] ?? 1) * 100)} min={0} max={200} step={5} unit="%" mark={100} changed={(tuned.layers[l] ?? 1) !== 1} onChange={(v) => setLayer(l, v / 100)} />
      ))}
      <Note>Switching pieces crossfades over five seconds. The volume is the mixer’s Music slider.</Note>
    </Section>
  );
}

function BodySection() {
  useTuned();
  return (
    <Section title="Body" meta={!feelSettings.bob || !feelSettings.breath || feelSettings.strength !== 1 ? "Changed" : "As designed"} hot={!feelSettings.bob || !feelSettings.breath || feelSettings.strength !== 1}>
      <DialToggle label="Head bob" checked={feelSettings.bob} changed={!feelSettings.bob} onChange={(v) => feelSettings.set({ bob: v })} />
      <DialToggle label="Breathing" checked={feelSettings.breath} changed={!feelSettings.breath} onChange={(v) => feelSettings.set({ breath: v })} />
      <DialSlider label="Bob strength" value={feelSettings.strength} min={0} max={2} step={0.05} unit="×" mark={1} changed={feelSettings.strength !== 1} onChange={(v) => feelSettings.set({ strength: v })} />
    </Section>
  );
}

function ChoicesSection() {
  useTuned();
  return (
    <Section title="Choices" meta={`Sound ${powerSound.get()} · ${tuned.moment === "discover" ? "Finding" : "Moment " + tuned.moment}`} hot={powerSound.get() !== "A" || tuned.moment !== "discover"}>
      <Row label="Power sound">
        <DialSegmented options={[{ value: "A", label: "A · Light" }, { value: "B", label: "B · Fire" }]} value={powerSound.get()} onChange={setPower} />
      </Row>
      <Row label="Power moment">
        <DialSegmented
          options={[
            { value: "discover", label: "Finding" },
            { value: "A", label: "A · Wonder" },
            { value: "B", label: "B · Pull" }
          ]}
          value={tuned.moment}
          onChange={(v) => setMoment(v as Moment)}
        />
      </Row>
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
  const n = changedCount();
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
        <div className="tw-title-row">
          <h1 className="tw-title">Workshop</h1>
          <button className="tw-icon" onClick={() => setOpen(false)} aria-label="Fold the sidebar away" title="Fold away">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        <div className="tw-copy-row">
          <button className="tw-primary" onClick={copy}>
            {copied ? "Copied" : "Copy settings"}
          </button>
          {/* a status, not a button; "Reset all" only once there is something to put back */}
          <span className={n ? "tw-count tw-count-on" : "tw-count"} aria-live="polite">{n ? `${n} changed` : "Nothing changed"}</span>
          {n ? (
            // an icon (with its name for screen readers and as a tooltip), so the row fits "12 changed" at any width
            <button className="tw-quiet tw-reset" onClick={resetAll} title="Reset all" aria-label="Reset all">
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M3.5 8a4.5 4.5 0 1 0 1.32-3.18M3.5 2.5v2.75h2.75" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="tw-sr">Reset all</span>
            </button>
          ) : null}
        </div>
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
        <Section title="Models" meta="In a grey studio">
          <Note>Pick a model to see it alone in a grey studio over the game, which pauses meanwhile.</Note>
          <ModelViewerControls />
        </Section>
      </div>
    </aside>
  );
}

// The model viewer's overlay sits over the game's view, beside the sidebar.
function ViewerHost() {
  return createPortal(
    <div className="tw-viewer">
      <ModelViewer />
    </div>,
    document.body
  );
}

export function mountTuner() {
  mix.remember();
  if (tuned.piece !== DEFAULT_PIECE) ambience.setPiece(tuned.piece);
  for (const [k, v] of Object.entries(tuned.layers)) musicLayers.set(k, v);
  // the layers again once the music has started (the first press)
  const once = () => window.setTimeout(() => musicLayers.apply(), 100);
  window.addEventListener("pointerdown", once, { once: true, capture: true });
  window.addEventListener("keydown", once, { once: true, capture: true });
  setCanvasSlot(<ViewerPause />);
  const host = document.createElement("div");
  host.id = "tuner";
  document.body.appendChild(host);
  createRoot(host).render(
    <>
      <Tuner />
      <ViewerHost />
    </>
  );
  (window as unknown as { __tuner: unknown }).__tuner = { settingsText, resetAll, changedCount };
}

// Studio data (DATA.md): the override layer and the live link between open pages. Each table's values the game reads
// (`live`, table.ts) are what its data file says plus the studio's overrides, `table → path → value`. A page that edits a
// table (the Workshop its sound and feel tables, Animations the clips' timing tables) is that table's owner: its edits
// are the overrides. They are
//   - kept in this browser (localStorage "portals-studio"), so a reload doesn't lose them;
//   - sent on BroadcastChannel("portals-studio") to every other open page of the site (a game tab, the Workshop, the
//     Animations page…), which writes them into its own live tables at once (the next sound, the next cast, the next
//     opening plays them);
//   - counted as "N unsaved" until Save (into the repo folder) or Export (a change list) makes them a file (save.ts).
// A page that owns no table (the game) takes the overrides only from an owner that is open (it asks with "hello" as it
// starts), so the plain game never plays someone's unsaved tuning by itself; `?studio` in its address takes the stored
// ones too. The game says what it is showing (its level and the clip) for later "open in" links.
// Saved but not yet built: the file holds the new values, the page's bundle the old ones. The override stays (so the game
// plays what was saved) but is not counted; once a build bundles that file (its rev), the note of it is dropped. A build
// of anything else (the list applied differently, or not at all) drops it too: what still differs from the new file
// then counts as unsaved, and Reset goes to the new file.
import { assignDeep, clone, diffData, getAt, resetLive, setAt, tableById, tableChanged, tables, type Diff, type Table } from "./table";

export type Overrides = Record<string, unknown>; // path → value
export type Showing = { level?: string; clip?: string; room?: string; at?: number };
type Saved = { rev: string; built?: string; data: Record<string, unknown>; how: "folder" | "export"; at: number }; // built: the bundled rev when saved
type Store = { v: 1; tables: Record<string, { set?: Overrides; saved?: Saved }> };
type Msg =
  | { t: "hello"; from: string; page: string }
  | { t: "state"; from: string; page: string; owns: string[]; tables: Record<string, { set: Overrides }> }
  | { t: "showing"; from: string; page: string; showing: Showing }
  | { t: "bye"; from: string };

const KEY = "portals-studio";
const CHANNEL = "portals-studio";
const me = Math.random().toString(36).slice(2, 10);
const hasWindow = typeof window !== "undefined";

const read = (): Store => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s && s.v === 1 && s.tables && typeof s.tables === "object") return s as Store;
  } catch {
    /* none, or no storage */
  }
  return { v: 1, tables: {} };
};
const write = (s: Store) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* not remembered */
  }
};

let page = "game";
let owns: string[] = [];
let source: (() => Record<string, Overrides>) | null = null; // a page whose edits live elsewhere (the timeline's)
const saved: Record<string, Saved> = {};
const remote = new Map<string, { page: string; tables: string[] }>(); // owners heard from
export const peers = new Map<string, { page: string; showing?: Showing; at: number }>();
const subs = new Set<() => void>();
let version = 0;
const emit = () => {
  version++;
  for (const s of subs) s();
};
let bc: BroadcastChannel | null = null;
let lastShowing: Showing | null = null;
const post = (m: Msg) => {
  try {
    bc?.postMessage(m);
  } catch {
    /* closed */
  }
};

// A table's live values made the file's (or the saved file's) plus these overrides.
function applyOverrides(t: Table, set: Overrides) {
  resetLive(t);
  const live = t.live as Record<string, unknown>;
  for (const [path, v] of Object.entries(set).sort((a, b) => a[0].length - b[0].length)) setAt(live, path, v);
}
// The overrides an owner has now: its edits (the timeline's), or what its live values differ from the file by.
function overridesOf(t: Table): Overrides {
  if (source) return source()[t.id] ?? {};
  return Object.fromEntries(diffData(t.schema, t.bundled, t.live).map((d) => [d.path, d.to]));
}
// The data an owner would write: the file's with its overrides.
function wanted(t: Table): Record<string, unknown> {
  if (!source) return clone(t.live) as Record<string, unknown>;
  const d = clone(t.bundled) as Record<string, unknown>;
  for (const [p, v] of Object.entries(overridesOf(t)).sort((a, b) => a[0].length - b[0].length)) setAt(d, p, v);
  return d;
}

export const studio = {
  get page() {
    return page;
  },
  get owns() {
    return owns;
  },
  joined: false,
  // Start: which tables this page edits, and (a page whose edits are kept elsewhere) where to read them. An owner takes
  // its stored overrides back into its live tables (unless its edits are elsewhere); every page asks the open owners for
  // theirs.
  join(p: string, o: { owns?: string[]; source?: () => Record<string, Overrides>; takeStored?: boolean } = {}) {
    this.joined = true;
    page = p;
    owns = o.owns ?? [];
    source = o.source ?? null;
    const store = read();
    for (const [id, e] of Object.entries(store.tables)) {
      const t = tableById(id);
      if (!t) continue;
      if (e.saved && e.saved.rev !== t.rev && (e.saved.built ?? t.rev) === t.rev) saved[id] = e.saved;
      else delete saved[id];
      const mine = owns.includes(id);
      if (e.set && ((mine && !source) || (!mine && o.takeStored))) {
        applyOverrides(t, e.set);
        tableChanged(id);
      }
    }
    if (hasWindow && typeof BroadcastChannel !== "undefined" && !bc) {
      bc = new BroadcastChannel(CHANNEL);
      bc.onmessage = (ev) => receive(ev.data as Msg);
      window.addEventListener("pagehide", () => post({ t: "bye", from: me }));
    }
    post({ t: "hello", from: me, page });
    this.publish();
  },
  // A value of a table this page edits: into the game, kept, sent.
  set(id: string, path: string, v: unknown) {
    const t = tableById(id);
    if (!t) return;
    setAt(t.live as Record<string, unknown>, path, v);
    tableChanged(id);
    this.publish();
  },
  get: (id: string, path: string) => getAt(tableById(id)?.live, path),
  // What the file holds now (the saved one if Save wrote it, else the bundled): the mark on a slider, what Reset goes to.
  base(id: string): unknown {
    const t = tableById(id);
    return saved[id]?.data ?? t?.bundled;
  },
  baseAt(id: string, path: string) {
    return getAt(this.base(id), path);
  },
  // Back to what the file holds: one table, one path, or every table this page edits.
  reset(id?: string, path?: string) {
    for (const t of tables()) {
      if (id ? t.id !== id : !owns.includes(t.id)) continue;
      if (path) setAt(t.live as Record<string, unknown>, path, getAt(this.base(t.id), path));
      else assignDeep(t.live as Record<string, unknown>, clone(this.base(t.id)) as Record<string, unknown>);
      tableChanged(t.id);
    }
    this.publish();
  },
  // The owner's overrides, kept and sent (after an edit; a page with `source` calls it after each of its own edits).
  publish() {
    const store = read();
    const was = JSON.stringify(store);
    const out: Record<string, { set: Overrides }> = {};
    for (const id of owns) {
      const t = tableById(id);
      if (!t) continue;
      const set = overridesOf(t);
      out[id] = { set };
      const e = (store.tables[id] ??= {});
      if (Object.keys(set).length) e.set = set;
      else delete e.set;
      if (saved[id]) e.saved = saved[id];
      else delete e.saved;
      if (!e.set && !e.saved) delete store.tables[id];
    }
    if (JSON.stringify(store) !== was) write(store); // nothing to keep (a page that owns nothing): no store made
    if (owns.length) post({ t: "state", from: me, page, owns, tables: out });
    emit();
  },
  // What isn't in a file yet, table by table: each path, what the file has (`from`) and what it would get (`to`).
  pending(): (Diff & { table: string })[] {
    const out: (Diff & { table: string })[] = [];
    for (const id of owns) {
      const t = tableById(id);
      if (t) for (const d of diffData(t.schema, this.base(id), wanted(t))) out.push({ ...d, table: id });
    }
    return out;
  },
  count() {
    return this.pending().length;
  },
  wanted: (id: string) => {
    const t = tableById(id);
    return t ? wanted(t) : null;
  },
  // The base rev of each table with changes: what the file is now (as built, or as saved).
  baseRev: (id: string) => saved[id]?.rev ?? tableById(id)?.rev ?? "",
  savedNote: (id: string) => saved[id] ?? null,
  // After Save or Export: the file now holds `data` (rev `rev`); the overrides stay until a build bundles it.
  markSaved(id: string, rev: string, data: Record<string, unknown>, how: Saved["how"]) {
    saved[id] = { rev, built: tableById(id)?.rev, data: clone(data), how, at: Date.now() };
    this.publish();
  },
  // The game: what it is showing, for "open in" links.
  announce(showing: Showing) {
    lastShowing = showing;
    peers.set(me, { page, showing, at: Date.now() });
    post({ t: "showing", from: me, page, showing });
  },
  // Owners heard from (page → tables), for a "live from the Workshop" note.
  remote: () => [...remote.values()],
  subscribe(fn: () => void) {
    subs.add(fn);
    return () => void subs.delete(fn);
  },
  version: () => version
};

function receive(m: Msg) {
  if (!m || typeof m !== "object" || (m as { from?: string }).from === me) return;
  if (m.t === "hello") {
    if (owns.length) studio.publish();
    if (lastShowing) post({ t: "showing", from: me, page, showing: lastShowing });
    return;
  }
  if (m.t === "bye") {
    remote.delete(m.from);
    peers.delete(m.from);
    emit();
    return;
  }
  if (m.t === "showing") {
    peers.set(m.from, { page: m.page, showing: m.showing, at: Date.now() });
    emit();
    return;
  }
  if (m.t === "state") {
    remote.set(m.from, { page: m.page, tables: m.owns });
    peers.set(m.from, { ...(peers.get(m.from) ?? {}), page: m.page, at: Date.now() });
    for (const id of m.owns) {
      const t = tableById(id);
      if (!t) continue;
      // a table this page also edits: another tab of the same page; the last edit wins (unless the edits live elsewhere)
      if (owns.includes(id) && source) continue;
      applyOverrides(t, m.tables[id]?.set ?? {});
      tableChanged(id);
    }
    if (owns.some((id) => m.owns.includes(id)) && !source) {
      const store = read();
      for (const id of m.owns) if (owns.includes(id)) (store.tables[id] ??= {}).set = m.tables[id]?.set;
      write(store);
    }
    emit();
  }
}

if (hasWindow) (window as unknown as { __studio: unknown }).__studio = studio; // for checks (tools/)

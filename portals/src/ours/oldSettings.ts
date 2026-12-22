// Before the studio's store (6 Dec), each Workshop setting had its own key in this browser: taken over once, as unsaved
// changes of the Workshop's tables (tuner.tsx calls it before it joins the studio). Whether to take them over is decided
// by what the store holds for those tables, not by the store existing: any page that opens first (the game, Levels,
// Animations) may have made one. Done once per browser ("portals-studio-old"), so a Reset all doesn't bring them back.
import { MIX_GROUPS } from "./mix.data";
// @ts-ignore plain JS module (typed or not, by the config)
import { LAYERS, PIECES } from "./audio.js";
import { studio } from "../shared/data/studio";

const KEY = "portals-studio";
const DONE = "portals-studio-old";
export const WORKSHOP_TABLES = ["mix", "music", "body", "choices"];

export function takeOldSettings() {
  try {
    if (localStorage.getItem(DONE) !== null) return;
    let store: { v: 1; tables: Record<string, unknown> } | null = null;
    try {
      store = JSON.parse(localStorage.getItem(KEY) ?? "null");
    } catch {
      /* unreadable: start a new one */
    }
    if (!store || store.v !== 1 || !store.tables || typeof store.tables !== "object") store = { v: 1, tables: {} };
    localStorage.setItem(DONE, "1");
    if (WORKSHOP_TABLES.some((t) => store!.tables[t])) return; // the store already holds the Workshop's own
    const old = (k: string) => {
      const v = localStorage.getItem(k);
      return v === null ? undefined : JSON.parse(v);
    };
    const sets: Record<string, Record<string, unknown>> = {};
    const put = (t: string, path: string, v: unknown) => {
      if (v !== undefined && JSON.stringify(v) !== JSON.stringify(studio.baseAt(t, path))) (sets[t] ??= {})[path] = v;
    };
    const m = old("portal-mix") as Record<string, number> | undefined;
    for (const g of MIX_GROUPS) if (typeof m?.[g.id] === "number") put("mix", g.id, Math.max(0, Math.min(2, m[g.id])));
    const piece = old("tw-piece");
    put("music", "piece", (PIECES as { id: string }[]).some((p) => p.id === piece) ? piece : undefined);
    const l = old("tw-layers") as Record<string, number> | undefined;
    for (const k of LAYERS as string[]) if (typeof l?.[k] === "number") put("music", "layers." + k, l[k]);
    const f = old("portal.bodyFeel") as { bob?: boolean; breath?: boolean; strength?: number } | undefined;
    if (f) for (const k of ["bob", "breath", "strength"] as const) put("body", k, f[k]);
    const ps = localStorage.getItem("power-sound");
    put("choices", "powerSound", ps === "A" || ps === "B" ? ps : undefined);
    const mo = old("tw-moment");
    put("choices", "powerMoment", mo === "discover" || mo === "A" || mo === "B" ? mo : undefined);
    if (!Object.keys(sets).length) return;
    for (const [t, set] of Object.entries(sets)) store.tables[t] = { set };
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* nothing to take over */
  }
}

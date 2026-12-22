// The Levels page's own state for the tools added in M5, M6 and M9 (painting, the fit ghost, route checks, Play, the
// spots, views and triggers), kept apart from store.ts (the level and its one edit path, which these still edit through)
// so each can change without the other. No React and no renderer here.
import * as L from "./store";

export type Pick = { kind: "start" | "lure" | "view" | "trigger" | "link" | "sound"; id: string } | null; // (Studio M5: "sound", a placed sound: soundUi.tsx)
export const T = {
  // select: click picks a piece; paint: click paints it (takes or refuses a portal), the whole piece or one face
  // (the studio's blockout tools, studio.tsx: draw a room on the plan, push or pull a face in the 3D view, cut a doorway
  // in a wall, measure on the plan)
  tool: "select" as "select" | "paint" | "draw" | "push" | "cut" | "ruler",
  brush: "refuses" as "takes" | "refuses",
  face: false,
  // the "would a portal fit here" ghost under the cursor in the 3D view, at this size (the game's portal size: 1.6 is a
  // new portal's, 0.4 to 3.2 the range)
  ghost: true,
  size: 1.6,
  // a spot, view, trigger or link picked (the inspector shows it instead of a piece)
  pick: null as Pick,
  // placing the picked spot in the 3D view: the next click on a floor puts it there
  placing: false,
  // walking the level in the game (play.tsx)
  playing: false,
  playN: 0,
  // (the studio) the movement overlays at the cursor: jump arcs, step-up, the fling from `drop` metres (M); the groups
  // hidden, the one isolated, the locked (shown, not picked); the ruler's ends on the plan
  metrics: false,
  drop: 4,
  hidden: [] as string[],
  isolate: null as string | null,
  locked: [] as string[],
  ruler: null as null | { a: [number, number]; b: [number, number] }
};
// (the studio) whether a group's pieces are drawn and picked
export const groupShown = (g: string | undefined) => (T.isolate ? (g ?? "other") === T.isolate : !T.hidden.includes(g ?? "other"));
export const groupPickable = (g: string | undefined) => groupShown(g) && !T.locked.includes(g ?? "other");

const subs = new Set<() => void>();
let ver = 0;
export const toolsVersion = () => ver;
export const subscribeTools = (f: () => void) => (subs.add(f), () => subs.delete(f));
export function toolsEmit() {
  ver++;
  for (const f of subs) f();
}
export function setTool(t: Partial<typeof T>) {
  Object.assign(T, t);
  toolsEmit();
  L.emit();
}
// Picking a spot or trigger lets go of the pieces, and picking a piece lets go of it.
export function pickItem(p: Pick) {
  T.pick = p;
  T.placing = false;
  if (p && L.S.sel.length) L.select(null);
  toolsEmit();
  L.emit();
}
L.subscribe(() => {
  if (T.pick && L.S.sel.length) {
    T.pick = null;
    T.placing = false;
    toolsEmit();
  }
});
export const playing = () => T.playing;

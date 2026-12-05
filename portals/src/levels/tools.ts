// The Levels page's own state for the tools added in M5, M6 and M9 (painting, the fit ghost, route checks, Play, the
// spots, views and triggers), kept apart from store.ts (the level and its one edit path, which these still edit through)
// so each can change without the other. No React and no renderer here.
import * as L from "./store";

export type Pick = { kind: "start" | "lure" | "view" | "trigger" | "link"; id: string } | null;
export const T = {
  // select: click picks a piece; paint: click paints it (takes or refuses a portal), the whole piece or one face
  tool: "select" as "select" | "paint",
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
  playN: 0
};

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

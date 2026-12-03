// A place inside the game's <Canvas> (main.tsx) that another page can fill: the workshop puts the model viewer's
// <ViewerPause /> there, so the game stops drawing while a model is shown. Empty in the game.
import { useSyncExternalStore, type ReactNode } from "react";

let inCanvas: ReactNode = null;
const listeners = new Set<() => void>();
export function setCanvasSlot(node: ReactNode) {
  inCanvas = node;
  for (const l of listeners) l();
}
export function CanvasSlot() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => inCanvas
  ) as ReactNode;
}

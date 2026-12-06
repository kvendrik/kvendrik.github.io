// Put a level in the game's one level slot (world.ts CISTERN_ROOM and CISTERN; levels.ts, LEVELS.md "The level
// registry"): its room (levelLive.ts fillRoom: boxes, light, air, style), its spots and its door loop (levelStory.ts).
// Before the rooms are built (main.tsx, for `?level=<id>`).
import type { LevelFile } from "./level";
import { fillRoom } from "./levelLive";
import { applyLink, applySpots } from "./levelStory";

export function putLevel(l: LevelFile) {
  fillRoom(l);
  applySpots(l);
  applyLink(l);
}

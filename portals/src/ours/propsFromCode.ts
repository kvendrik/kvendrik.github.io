// The cistern's props as the code placed them before they moved into the level file (levels M7): the frozen reference
// that tools/levelProps.ts wrote the file's prop pieces from and test/level.ts checks them against (every number the
// same double). Nothing in the game reads this; cistern.ts places the level's prop pieces (levelLive.ts liveProps()).
import { CISTERN } from "../29-portal/world";

export type Placing = {
  file: string;
  // Which of the file's meshes (by index, after sorting by height, tallest first); all of them if left out.
  part?: number;
  // The size it is set to: its height (or, with `across`, its widest side across) in metres.
  height?: number;
  across?: number;
  at: [number, number, number];
  // Turned about y, then tipped (radians about x and z, for something lying down).
  yaw?: number;
  tip?: [number, number];
  // How deep its base is sunk below `at` (a drum bedded in silt, a jar settled in), in metres.
  sink?: number;
  // Darker and duller, for a thing long under water or in the damp.
  wet?: number;
  // Set against a wall facing +z at `at`'s z: its back on the wall's face (rather than centred on it).
  flush?: boolean;
  // Carved stone, not the scan's painted surface: its colour greyed to the room's sandstone, a trace of its pigment kept
  // in the recesses, darkened and damp below its middle (where the water has run for centuries).
  stone?: boolean;
  // An old jar (`aged`): its seed for its own tint and grime, and how much of its rim is broken away (0 whole).
  aged?: { seed: number; broken?: number };
};

const C = CISTERN;
const W = C.walk;
export const propsFromCode = (): Placing[] => [
  // Old jars in the aisles and on the gallery, one fallen and broken on its side, some with their rims broken away.
  { file: "antique_ceramic_vase_01", height: 0.62, at: [10.24, W, -5.77], yaw: 0.3, aged: { seed: 1 } },
  { file: "antique_ceramic_vase_01", height: 0.47, at: [9.54, W, -6.21], yaw: 2.1, aged: { seed: 2, broken: 0.7 } },
  { file: "antique_ceramic_vase_01", height: 0.58, at: [-10.33, W, 7.7], yaw: 1.2, aged: { seed: 3, broken: 0.35 } },
  { file: "antique_ceramic_vase_01", height: 0.55, at: [-9.45, W + 0.15, 6.65], yaw: 0.6, tip: [0, Math.PI / 2 - 0.12], aged: { seed: 4, broken: 1 } },
  { file: "antique_ceramic_vase_01", height: 0.66, at: [10.15, C.gallery.top, -9.19], yaw: 2.6, aged: { seed: 5 } },
  // A broken column standing at the walk's south-west corner, and drums of others fallen in the water and the aisle.
  { file: "columns", part: 0, height: 2.1, at: [-4.81, W, 6.83], yaw: 0.5 },
  { file: "columns", part: 2, height: 0.62, at: [4.11, W, 0.44], yaw: 0.2, tip: [Math.PI / 2, 0], sink: 0.04, wet: 0.2 },
  { file: "columns", part: 3, height: 0.55, at: [9.1, W, -2.62], yaw: 1.4, tip: [Math.PI / 2, 0], sink: 0.02 },
  { file: "columns", part: 1, height: 1.1, at: [-9.28, W, -4.81], yaw: -0.4 },
  // On the shrine's plinth, in the light from the hole over it: an offering jar.
  { file: "antique_ceramic_vase_01", height: 0.62, at: [C.shrine.x[0] + 0.55, C.shrine.top + 0.55, 4.07], yaw: 0.7, aged: { seed: 6 } },
  // On the east ledge: the climber's jars.
  { file: "antique_ceramic_vase_01", height: 0.5, at: [10.15, C.ledge, 3.76], yaw: 0.9, aged: { seed: 7, broken: 0.5 } },
  { file: "antique_ceramic_vase_01", height: 0.4, at: [10.33, C.ledge, 8.4], yaw: 2.2, tip: [0, Math.PI / 2 - 0.1], aged: { seed: 8, broken: 0.8 } },
  // (Coordinator, round 4: the big floor wants things that tell its scale and its story.) Stones fallen from the roof
  // where it gave way (round the collapse's patch of light, east of the way to the lure), and from round the third hole
  // by the block; another drum of a column out in the west nave; a jar toppled by the east arcade. ("Rock Scan - 13" by
  // Loic Norgeot, Sketchfab, CC BY 4.0, scaled up to roof stones.)
  { file: "fallen_stone", across: 1.05, at: [3.24, W, 2.71], yaw: 0.4, sink: 0.05, wet: 0.15 },
  { file: "fallen_stone", across: 0.55, at: [1.49, W, 3.15], yaw: 2.2, sink: 0.03 },
  { file: "fallen_stone", across: 0.42, at: [2.98, W, 0.88], yaw: 1.1, sink: 0.02 },
  { file: "fallen_stone", across: 0.3, at: [3.85, W, 1.93], yaw: 2.9, sink: 0.02 },
  { file: "fallen_stone", across: 0.85, at: [-3.24, W, -5.25], yaw: 0.9, sink: 0.04, wet: 0.1 },
  { file: "fallen_stone", across: 0.38, at: [-3.76, W, -4.29], yaw: 2.4, sink: 0.02 },
  { file: "fallen_stone", across: 0.6, at: [-6.48, W, 1.4], yaw: 1.7, sink: 0.03 },
  { file: "fallen_stone", across: 0.5, at: [5.42, W, -4.73], yaw: 0.2, sink: 0.03 },
  { file: "columns", part: 2, height: 0.6, at: [-4.02, W, 2.98], yaw: 1.2, tip: [Math.PI / 2, 0], sink: 0.03 },
  { file: "antique_ceramic_vase_01", height: 0.52, at: [6.04, W + 0.16, -1.93], yaw: 0.5, tip: [0, Math.PI / 2 - 0.08], aged: { seed: 9, broken: 0.6 } }
];

// The cistern's puddles as room.tsx (wetFor) listed them before they moved into the level file (`room.puddles`: x, z and
// size, levels M7), frozen, for tools/levelPuddles.ts and test/level.ts. (Besides these, a puddle forms under each drip,
// and the pool is wet through: both still the code's.)
export const puddlesFromCode = (): [number, number, number][] => [[0.53, 6.39, 1.5], [-7.61, -4.9, 1.3], [9.1, 1.14, 1.1], [-3.15, 7.61, 1.0], [8.31, 7.88, 1.4], [-9.28, -1.93, 0.9], [2.71, -6.12, 0.9], [2.36, 1.57, 1.3], [4.81, 5.25, 1.1], [3.41, 3.15, 0.9], [-2.54, -3.41, 0.8], [-3.68, -6.74, 0.8], [-8.4, 5.25, 1.0], [9.28, -3.85, 0.9], [-3.85, 8.22, 0.9], [4.9, -5.77, 1.0]];

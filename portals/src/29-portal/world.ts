import * as THREE from "three/webgpu";
// Port (levels, M1): the cistern is built from its level file (levels/cistern.level.json, LEVELS.md).
import cisternLevel from "../../levels/cistern.level.json";
import { roomFromLevel, type LevelFile, type SpecialPiece, type Specials } from "../ours/level";
// Port (levels, M4): the side chamber a special piece with parameters (its boxes and layout from its piece).
import { sideChamberSpecial, sideLayout, sideParams, sunSlope } from "../ours/sideChamberKit";

// The rooms to throw portals round. Everything solid is an axis-aligned box; every portal goes on a face of one. Each
// room brings its own light (the sun or moon through its openings), its own air, and where you start. The plants that
// have grown over them (plants.ts) are dressing only: nothing you walk into or throw a portal at.

// floor, wall and block are the room's main stone; accent its dressing (pilasters, beams, columns' bases and caps, a
// cornice); trim the thin dark or painted parts; soil the earth in a planter; water the still pool; glow a lamp's shade;
// hidden something solid that is drawn otherwise (a tree's trunk).
export type Kind = "floor" | "wall" | "block" | "accent" | "trim" | "soil" | "water" | "glow" | "hidden";
// `refuse`: a face no portal takes (portal.ts's landing), for a room built as a portal puzzle (the cistern); left out,
// every face takes one, as in the game's rooms.
// `seeThrough`: solid to walk into, but a thrown portal (raycast) passes it, as through a balustrade's posts.
// `floorAt`: the floor a wall's face stands on, where it is not the room's own floor (the cistern's walk): a portal low on
// the face sits down on it, so you can walk in (portal.ts's landing).
// `tag`: a name the game can find a box by (the cistern's "entryDoor", made solid or passable as its door shuts or opens).
export type Box = { min: THREE.Vector3; max: THREE.Vector3; kind: Kind; refuse?: boolean; seeThrough?: boolean; floorAt?: number; tag?: string };
// An opening the sun or moon comes in through: a rectangle in the plane `axis = at`, spanning `u` and `v` on the other two
// axes (in x, y, z order).
export type Opening = { axis: 0 | 1 | 2; at: number; u: [number, number]; v: [number, number] };
// A bed of earth for things to grow in (its top, in x and z), and where a tree stands.
export type Bed = { x: [number, number]; z: [number, number]; y: number };

// (Levels, the studio: a level's room is named for the level, its id; the game's own rooms keep their names.)
export type RoomName = "hall" | "gallery" | "night" | "court" | "cistern" | "stairhall" | (string & {});
export type Room = {
  name: RoomName;
  label: string;
  // Port (levels, the studio): the look it is drawn in (its stone, light, air, water and sound): a level says its own
  // (`style` in levels/<id>.level.json, LEVELS.md "Styles"); left out, the room's name (the game's own rooms, each its
  // own look). styleOf() reads it.
  style?: string;
  boxes: Box[];
  // The open space inside, for a portal to stay within.
  inside: { min: THREE.Vector3; max: THREE.Vector3 };
  openings: Opening[];
  sun: { dir: THREE.Vector3; colour: string; intensity: number; soft: number };
  fill: { sky: string; ground: string; intensity: number };
  bounce: { pos: [number, number, number]; colour: string; intensity: number };
  lamps: { pos: [number, number, number]; colour: string; intensity: number }[];
  // Wall lanterns (iron and glass, drawn by room.tsx), each lighting a warm pool round it: where it hangs and which way
  // its face looks.
  sconces: { at: [number, number, number]; out: [number, number, number] }[];
  sky: { low: string; high: string; glow: number };
  shafts: { colour: string; strength: number };
  air: { tint: string; amount: number };
  // How much the air stirs the plants (a draught indoors, a breeze outside).
  wind: number;
  beds: Bed[];
  trees: { x: number; z: number; y: number; size: number; seed: number }[];
  exposure: number;
  start: { feet: [number, number, number]; yaw: number };
  // How far out from the room's middle the sun's shadow map reaches, where the default (half the room's diagonal and a
  // metre) is too little: a sun near overhead sees a tall room's top corners outside it, and lights them.
  shadowReach?: number;
};

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, kind: Kind = "block"): Box => ({
  min: new THREE.Vector3(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)),
  max: new THREE.Vector3(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)),
  kind
});
const T = 0.6;

// A closed shell: floor, ceiling (unless open to the sky), and four walls; `east` cut by the given openings (along z,
// with their bottom and top).
function shell(x: number, z: number, h: number, east: { z: number; w: number; y0: number; y1: number }[], roof = true) {
  const list: Box[] = [box(-x - T, -T, -z - T, x + T, 0, z + T, "floor")];
  if (roof) list.push(box(-x - T, h, -z - T, x + T, h + T, z + T, "wall"));
  list.push(box(-x - T, 0, -z - T, -x, h, z + T, "wall"), box(-x, 0, -z - T, x, h, -z, "wall"), box(-x, 0, z, x, h, z + T, "wall"));
  if (!east.length) list.push(box(x, 0, -z, x + T, h, z, "wall"));
  else {
    const y0 = Math.min(...east.map((o) => o.y0));
    const y1 = Math.max(...east.map((o) => o.y1));
    list.push(box(x, 0, -z, x + T, y0, z, "wall"), box(x, y1, -z, x + T, h, z, "wall"));
    let from = -z;
    for (const o of east) {
      if (o.y0 > y0) list.push(box(x, y0, o.z - o.w / 2, x + T, o.y0, o.z + o.w / 2, "wall"));
      if (o.y1 < y1) list.push(box(x, o.y1, o.z - o.w / 2, x + T, y1, o.z + o.w / 2, "wall"));
      list.push(box(x, y0, from, x + T, y1, o.z - o.w / 2, "wall"));
      from = o.z + o.w / 2;
    }
    list.push(box(x, y0, from, x + T, y1, z, "wall"));
  }
  return list;
}
const eastOpenings = (x: number, east: { z: number; w: number; y0: number; y1: number }[]): Opening[] => east.map((o) => ({ axis: 0, at: x, u: [o.y0, o.y1], v: [o.z - o.w / 2, o.z + o.w / 2] }));

// A planter: four low kerbs round a bed of earth a little below their tops.
function planter(x0: number, z0: number, x1: number, z1: number, h: number, kind: Kind = "accent", kerb = 0.14) {
  const list = [
    box(x0, 0, z0, x1, h, z0 + kerb, kind),
    box(x0, 0, z1 - kerb, x1, h, z1, kind),
    box(x0, 0, z0 + kerb, x0 + kerb, h, z1 - kerb, kind),
    box(x1 - kerb, 0, z0 + kerb, x1, h, z1 - kerb, kind),
    box(x0 + kerb, 0, z0 + kerb, x1 - kerb, h - 0.08, z1 - kerb, "soil")
  ];
  const bed: Bed = { x: [x0 + kerb, x1 - kerb], z: [z0 + kerb, z1 - kerb], y: h - 0.08 };
  return { list, bed };
}

// A tall concrete hall in the low evening sun, four slits in its east wall, a mezzanine along the back, pilasters down
// its sides and a coffered ceiling; ivy has got in and climbs the piers between the slits, the west wall and over the
// mezzanine's edge, and ferns and grass come up through the joints in the paving.
const hall = (): Room => {
  const x = 9;
  const z = 8;
  const h = 8;
  const east = [-5.4, -1.8, 1.8, 5.4].map((s) => ({ z: s, w: 1.1, y0: 1.2, y1: 6.6 }));
  const boxes = shell(x, z, h, east);
  boxes.push(
    box(-x, 3.7, -z, x, 4.0, -4.4),
    box(-x, 4.0, -4.62, x, 5.05, -4.4),
    box(-4.35, 0, -5.1, -3.65, 3.7, -4.4),
    box(3.65, 0, -5.1, 4.35, 3.7, -4.4),
    box(2.2, 0, 0.6, 4.6, 0.9, 3.0),
    box(2.8, 0.9, 1.1, 4.0, 1.7, 2.5),
    box(-6.2, 0, 1.4, -3.6, 0.45, 4.2),
    box(-7.4, 0, -2.6, -5.6, 2.4, -0.8),
    // A strip of skirting along the walls.
    box(-x, 0, -z, -x + 0.06, 0.12, z, "trim"),
    box(-x, 0, z - 0.06, x, 0.12, z, "trim")
  );
  // Pilasters down the west wall and either side of the door behind you, standing proud of the wall by a hand.
  for (const c of [-1.6, 2.6]) boxes.push(box(-x, 0, c - 0.38, -x + 0.34, h, c + 0.38, "accent"));
  for (const c of [-4.8, 4.8]) boxes.push(box(c - 0.38, 0, z - 0.34, c + 0.38, h, z, "accent"));
  // The coffers: deep beams across the ceiling both ways, and a lip along the mezzanine's front.
  for (const c of [-0.2, 4]) boxes.push(box(-x, h - 0.7, c - 0.24, x, h, c + 0.24, "accent"));
  for (const c of [-4.5, 0, 4.5]) boxes.push(box(c - 0.24, h - 0.7, -4.4, c + 0.24, h, z, "accent"));
  boxes.push(box(-x, 3.55, -4.48, x, 3.7, -4.3, "accent"));
  // A planter along the west wall by the door, another in front of the middle pier of the slits.
  const a = planter(-x + 0.34, 4.1, -7.1, 7.6, 0.62);
  const b = planter(7.6, -1.0, x, 1.0, 0.5);
  boxes.push(...a.list, ...b.list);
  return {
    name: "hall",
    label: "Hall",
    boxes,
    inside: { min: new THREE.Vector3(-x, 0, -z), max: new THREE.Vector3(x, h, z) },
    openings: eastOpenings(x, east),
    sun: { dir: new THREE.Vector3(1, 0.5, 0.22).normalize(), colour: "#ffb46e", intensity: 7.5, soft: 3 },
    fill: { sky: "#b49c84", ground: "#8a6a50", intensity: 0.5 },
    bounce: { pos: [0, 2.8, -0.5], colour: "#ffa860", intensity: 45 },
    lamps: [],
    sconces: [],
    sky: { low: "#ffb46a", high: "#7f9cd8", glow: 3 },
    shafts: { colour: "#ffb26b", strength: 0.95 },
    air: { tint: "#b49a7c", amount: 0.07 },
    wind: 0.35,
    beds: [a.bed, b.bed],
    trees: [],
    exposure: 1.25,
    start: { feet: [0, 0, 6.5], yaw: 0 }
  };
};

// A white gallery loft in soft daylight: three tall mullioned windows, a pale oak floor and oak beams, a free-standing
// wall to hang portals on, an olive tree in a planter by the windows and plants on the plinths and hanging from the beams.
const gallery = (): Room => {
  const x = 10;
  const z = 8;
  const h = 7;
  const centres = [-4.6, 0, 4.6];
  const east = centres.map((s) => ({ z: s, w: 2.4, y0: 0.7, y1: 6.0 }));
  const boxes = shell(x, z, h, east);
  boxes.push(
    box(-2.5, 0, -1.6, 3.5, 3.4, -1.3),
    box(-2.6, 3.4, -1.66, 3.6, 3.52, -1.24, "accent"),
    box(-7.5, 0, 2.5, -6.3, 1.1, 3.7),
    box(-7.5, 0, -5.5, -6.3, 0.9, -4.3),
    box(5.8, 0, 4.0, 6.8, 1.0, 5.0),
    box(-x, 0, -z, x, 0.1, -z + 0.05, "trim"),
    box(-x, 0, -z, -x + 0.05, 0.1, z, "trim"),
    box(-x, 0, z - 0.05, x, 0.1, z, "trim")
  );
  // Each window split by a mullion and a transom, with a deep sill.
  const panes: Opening[] = [];
  for (const c of centres) {
    boxes.push(box(x, 0.7, c - 0.07, x + T, 6.0, c + 0.07, "trim"), box(x, 4.3, c - 1.2, x + T, 4.44, c + 1.2, "trim"), box(x - 0.22, 0.6, c - 1.32, x, 0.7, c + 1.32, "trim"));
    for (const [z0, z1] of [
      [c - 1.2, c - 0.07],
      [c + 0.07, c + 1.2]
    ])
      for (const [y0, y1] of [
        [0.7, 4.3],
        [4.44, 6.0]
      ])
        panes.push({ axis: 0, at: x, u: [y0, y1], v: [z0, z1] });
  }
  // Oak beams across the ceiling.
  for (let c = -7.5; c <= 7.5; c += 2.5) boxes.push(box(c - 0.13, h - 0.42, -z, c + 0.13, h, z, "accent"));
  // A long bed under the north wall, and the olive's planter by the windows.
  const a = planter(-x, -z, -3.2, -z + 0.9, 0.45, "accent");
  const b = planter(5.4, -6.2, 7.8, -3.8, 0.62, "accent");
  boxes.push(...a.list, ...b.list);
  return {
    name: "gallery",
    label: "Gallery",
    boxes,
    inside: { min: new THREE.Vector3(-x, 0, -z), max: new THREE.Vector3(x, h, z) },
    openings: panes,
    sun: { dir: new THREE.Vector3(1, 0.5, 0.6).normalize(), colour: "#fff0da", intensity: 3.8, soft: 2.5 },
    fill: { sky: "#e8ecf2", ground: "#c9b8a2", intensity: 1.15 },
    bounce: { pos: [2, 2.6, 0.5], colour: "#ffe2c0", intensity: 32 },
    lamps: [],
    sconces: [],
    sky: { low: "#fff4e4", high: "#b8d0f2", glow: 2.6 },
    shafts: { colour: "#fff0dc", strength: 0.55 },
    air: { tint: "#e4e6ea", amount: 0.06 },
    wind: 0.3,
    beds: [a.bed, b.bed],
    trees: [{ x: 6.6, z: -5.0, y: 0.54, size: 0.8, seed: 11 }],
    exposure: 1.05,
    start: { feet: [0, 0, 6], yaw: 0.15 }
  };
};

// A brick atrium at night: moonlight down through a slot in the roof, between its beams, onto polished granite; two
// arcades of brick columns on stone bases under stone lintels, a still pool in the middle, two warm lamps low on the
// walls. Ivy hangs in long tails from the slot and climbs the columns.
const night = (): Room => {
  const x = 11;
  const z = 7;
  const h = 10;
  const boxes: Box[] = [
    box(-x - T, -T, -z - T, x + T, 0, z + T, "floor"),
    box(-x - T, h, -z - T, x + T, h + T, -1.1, "wall"),
    box(-x - T, h, 1.1, x + T, h + T, z + T, "wall"),
    box(-x - T, h, -1.1, -7, h + T, 1.1, "wall"),
    box(7, h, -1.1, x + T, h + T, 1.1, "wall"),
    box(-x - T, 0, -z - T, -x, h, z + T, "wall"),
    box(x, 0, -z - T, x + T, h, z + T, "wall"),
    box(-x, 0, -z - T, x, h, -z, "wall"),
    box(-x, 0, z, x, h, z + T, "wall")
  ];
  const columns = [-6, -2, 2, 6];
  for (const cx of columns)
    for (const cz of [-3.8, 3.8]) {
      boxes.push(box(cx - 0.45, 0, cz - 0.45, cx + 0.45, h, cz + 0.45));
      // A stone base and a cap where the lintel meets it.
      boxes.push(box(cx - 0.6, 0, cz - 0.6, cx + 0.6, 0.55, cz + 0.6, "accent"), box(cx - 0.6, 6.7, cz - 0.6, cx + 0.6, 7.05, cz + 0.6, "accent"));
    }
  // The lintels along each arcade, and a stone band round the walls at the same height.
  for (const cz of [-3.8, 3.8]) boxes.push(box(-6.45, 7.05, cz - 0.42, 6.45, 7.75, cz + 0.42, "accent"));
  boxes.push(
    box(-x, 7.05, -z, -x + 0.18, 7.4, z, "accent"),
    box(x - 0.18, 7.05, -z, x, 7.4, z, "accent"),
    box(-x, 7.05, -z, x, 7.4, -z + 0.18, "accent"),
    box(-x, 7.05, z - 0.18, x, 7.4, z, "accent")
  );
  // Beams across the slot in the roof: the moonlight comes down between them.
  const beams = [-3.5, 0, 3.5];
  for (const bx of beams) boxes.push(box(bx - 0.17, h - 0.45, -1.1, bx + 0.17, h, 1.1, "accent"));
  // The pool: a stone kerb round still black water.
  boxes.push(
    box(-1.6, 0, -0.9, 1.6, 0.55, -0.72, "accent"),
    box(-1.6, 0, 0.72, 1.6, 0.55, 0.9, "accent"),
    box(-1.6, 0, -0.72, -1.42, 0.55, 0.72, "accent"),
    box(1.42, 0, -0.72, 1.6, 0.55, 0.72, "accent"),
    box(-1.42, 0, -0.72, 1.42, 0.4, 0.72, "water")
  );
  // The lamps' shades, glowing, on stone brackets.
  boxes.push(box(-x, 2.6, -4.3, -x + 0.25, 3.1, -3.7, "glow"), box(x - 0.25, 2.6, 3.7, x, 3.1, 4.3, "glow"));
  boxes.push(box(-x, 2.45, -4.4, -x + 0.32, 2.6, -3.6, "accent"), box(x - 0.32, 2.45, 3.6, x, 2.6, 4.4, "accent"));
  // Beds along the foot of the long walls, between the arcades and the walls.
  const a = planter(-9.4, -z, -4.4, -z + 0.8, 0.42);
  const b = planter(4.4, z - 0.8, 9.4, z, 0.42);
  boxes.push(...a.list, ...b.list);
  const slot: [number, number][] = [
    [-7, -3.67],
    [-3.33, -0.17],
    [0.17, 3.33],
    [3.67, 7]
  ];
  return {
    name: "night",
    label: "Night",
    boxes,
    inside: { min: new THREE.Vector3(-x, 0, -z), max: new THREE.Vector3(x, h, z) },
    openings: slot.map((u) => ({ axis: 1, at: h, u, v: [-1.1, 1.1] })),
    sun: { dir: new THREE.Vector3(0.28, 1, 0.12).normalize(), colour: "#8fb0ff", intensity: 3.6, soft: 2 },
    fill: { sky: "#26366a", ground: "#1e1712", intensity: 0.5 },
    bounce: { pos: [0, 2.6, 0], colour: "#7f9cff", intensity: 14 },
    lamps: [
      { pos: [-x + 0.6, 2.85, -4], colour: "#ffa04a", intensity: 30 },
      { pos: [x - 0.6, 2.85, 4], colour: "#ffa04a", intensity: 30 }
    ],
    // Lanterns on the aisle faces of the columns the ivy has left bare, and one at each end of the aisle.
    sconces: [
      ...(
        [
          [-2, -3.8],
          [6, -3.8],
          [-6, 3.8],
          [2, 3.8],
          [6, 3.8]
        ] as [number, number][]
      ).map(([cx, cz]) => ({ at: [cx, 2.45, cz - Math.sign(cz) * 0.456] as [number, number, number], out: [0, 0, -Math.sign(cz)] as [number, number, number] })),
      { at: [-x + 0.004, 2.6, 0], out: [1, 0, 0] },
      { at: [x - 0.004, 2.6, 0], out: [-1, 0, 0] }
    ],
    sky: { low: "#1a2448", high: "#0a1024", glow: 0.6 },
    shafts: { colour: "#9cb8ff", strength: 1.2 },
    air: { tint: "#2e3a5c", amount: 0.12 },
    wind: 0.25,
    beds: [a.bed, b.bed],
    trees: [],
    exposure: 1.35,
    start: { feet: [-8.5, 0, 4.6], yaw: -0.95 }
  };
};

// A sandstone courtyard open to a hot blue sky: a terrace along one side you can only reach by portal, under a pergola
// grown over with vine; a tree in a raised bed throwing dappled shade; a cornice round the top of the walls.
const court = (): Room => {
  const x = 12;
  const z = 9;
  const h = 7.5;
  const boxes = shell(x, z, h, [], false);
  boxes.push(box(-x, 0, -z, x, 3.6, -5.6), box(-3, 0, 1, -1, 4.2, 3), box(4, 0, -1.5, 7.5, 1.2, 1.5), box(5, 1.2, -0.8, 6.6, 2.0, 0.8), box(-9, 0, 3, -6, 0.6, 6), box(8.5, 0, 5, 10.5, 5.5, 7));
  // The terrace's coping, and the pergola over it: piers on the terrace, a beam along them, rafters back to the wall.
  boxes.push(box(-x, 3.6, -5.8, x, 3.78, -5.5, "accent"));
  for (const c of [-9, -3.5, 2, 7.5]) {
    boxes.push(box(c - 0.28, 3.6, -6.4, c + 0.28, 6.9, -5.84, "accent"));
    boxes.push(box(c - 0.1, 6.9, -z, c + 0.1, 7.15, -5.6));
  }
  boxes.push(box(-x, 6.9, -6.35, x, 7.2, -5.9, "accent"));
  // The cornice round the top of the walls.
  boxes.push(
    box(-x - T, h, -z - T, x + T, h + 0.35, -z + 0.25, "accent"),
    box(-x - T, h, z - 0.25, x + T, h + 0.35, z + T, "accent"),
    box(-x - T, h, -z, -x + 0.25, h + 0.35, z, "accent"),
    box(x - 0.25, h, -z, x + T, h + 0.35, z, "accent")
  );
  // The tree's raised bed, and its trunk (a box, so you can't walk through it).
  const bed = planter(-8.2, -4.2, -4.8, -0.8, 0.6, "accent", 0.22);
  boxes.push(...bed.list, box(-6.72, 0.52, -2.72, -6.28, 3.0, -2.28, "hidden"));
  // A low bed along the foot of the west wall, a young tree in it.
  const west = planter(-x, -5.6, -x + 1.0, 2.6, 0.4, "accent");
  boxes.push(...west.list, box(-11.68, 0.32, -1.68, -11.32, 2.6, -1.32, "hidden"));
  // A second raised bed and tree in the sun on the east side.
  const east = planter(4.6, 3.9, 7.4, 6.7, 0.55, "accent", 0.2);
  boxes.push(...east.list, box(5.78, 0.47, 5.08, 6.22, 3.0, 5.52, "hidden"));
  return {
    name: "court",
    label: "Courtyard",
    boxes,
    inside: { min: new THREE.Vector3(-x, 0, -z), max: new THREE.Vector3(x, h + 20, z) },
    openings: [],
    sun: { dir: new THREE.Vector3(-0.7, 0.85, 0.3).normalize(), colour: "#ffefd6", intensity: 7.5, soft: 1.5 },
    fill: { sky: "#b0c8ec", ground: "#d8a878", intensity: 1.25 },
    bounce: { pos: [0, 2.6, 1], colour: "#ffe4c8", intensity: 18 },
    lamps: [],
    sconces: [],
    sky: { low: "#d8ecff", high: "#3d7fe0", glow: 1.5 },
    shafts: { colour: "#ffffff", strength: 0 },
    air: { tint: "#d6e4f2", amount: 0.05 },
    wind: 1,
    beds: [bed.bed, west.bed, east.bed],
    trees: [
      { x: -6.5, z: -2.5, y: 0.52, size: 1.5, seed: 3 },
      { x: 6, z: 5.3, y: 0.47, size: 1.35, seed: 8 },
      { x: -11.5, z: -1.5, y: 0.32, size: 1.0, seed: 5 }
    ],
    exposure: 0.95,
    start: { feet: [0, 0, 7.5], yaw: 0 }
  };
};

// A slab from (x0, z0) to (x1, z1) between y0 and y1, pierced by rectangular holes (x0, x1, z0, z1 each): the columns
// between the holes' edges, each cut round the holes that cross it.
function pierced(x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, holes: [number, number, number, number][], kind: Kind) {
  const list: Box[] = [];
  const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].filter((v) => v >= x0 && v <= x1).sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) {
    const [a, b] = [xs[i], xs[i + 1]];
    const crossing = holes.filter((h) => h[0] < b - 1e-6 && h[1] > a + 1e-6).sort((p, q) => p[2] - q[2]);
    let from = z0;
    for (const h of crossing) {
      if (h[2] > from) list.push(box(a, y0, from, b, y1, h[2], kind));
      from = Math.max(from, h[3]);
    }
    if (from < z1) list.push(box(a, y0, from, b, y1, z1, kind));
  }
  return list;
}

// The cistern's layout, shared with its dressing (room.tsx, plants.ts, cistern.ts) and the game (index.tsx).
// Port (user, round 3): no water in the hall. Where the pool was is floor, level and paved like the rest (nothing marks
// where the water was); the
// gallery is a balcony on piers with open floor under it; the doorway out (the exit, high on the north wall off the
// gallery) and the doorway in (the entry, at floor level in the south wall behind where you start) are the same size,
// the same daylight and stair beyond each, so the game can loop one into the other; a stone slab shuts the entry.
type Doorway = { pos: [number, number, number]; normal: [number, number, number]; width: number; height: number };
// The side chamber (user, round 3: "a room to the side that has the water and altar we had, with the light shining on the
// altar through the ceiling"), off the east wall through a stepped corbel arch: an octagon 8 m across, walled to 4.2 m
// and corbel-vaulted in six courses to an oculus at 6.9 m; still black-green water in a square pool, an island in it with
// the altar, the vault leaning a little so the oculus at its crown drops the sun straight onto the altar. Drawn by
// sideChamber.ts; its solid parts here (hidden boxes, the octagon's diagonal walls in steps behind them).
// The cistern's hall, inner faces (user, round 4: "twice the size": 25 × 22 m and 12 m high, from 18 × 16 × 10; then,
// playtest: "kind of nice, leave it", but 1.5 times, not twice: 22 × 19.6 m and 10.5 m high). `K` is that last step, from
// the twice-size layout every hand-placed spot below was set out in: each is that spot scaled by K about the middle.
const HALL = { x: 11.0, z: 9.8, roof: 10.5 };
const K = 0.875;
const k = (v: number) => Math.round(v * K * 100) / 100;
// A hole in the roof over the patch of floor (at height y) its sun should land on: the patch moved up the sun's slope.
const holeOver = (px: number, pz: number, hx: number, hz: number, y: number): [number, number, number, number] => {
  const ux = px + 0.22 * (HALL.roof - y);
  const uz = pz + 0.34 * (HALL.roof - y);
  return [ux - hx, ux + hx, uz - hz, uz + hz].map((v) => Math.round(v * 100) / 100) as [number, number, number, number];
};
const SIDE = (() => {
  // (Playtest: the altar room bigger, about 1.5 times: 9.8 m across, from 8, and a little taller.)
  const inradius = 4.9;
  const centre: [number, number] = [HALL.x + 1.2 + inradius, -0.5];
  const wallTop = 4.6;
  const courses = 6;
  const course = 0.5;
  const crown = wallTop + courses * course;
  // (User: the altar a single plain block, lower: 0.75 m on the island, 1.3 × 0.8 m on top.)
  const altarTop = 1.45;
  // The sun's slope (the cistern's sun, x and z per metre of height): the crown's oculus sits up-sun of the altar.
  const sun = [0.22, 0.34];
  const lean: [number, number] = [sun[0] * (crown - altarTop), sun[1] * (crown - altarTop)];
  const top: [number, number] = [centre[0] + lean[0], centre[1] + lean[1]];
  const hole = 1.0;
  return {
    centre,
    inradius,
    wallTop,
    courses,
    course,
    crown,
    // Where the crown's oculus lies (x0, x1, z0, z1: the octagon's box) and its centre; the vault's lean to it.
    oculus: [top[0] - hole, top[0] + hole, top[1] - hole, top[1] + hole] as [number, number, number, number],
    oculusCentre: top,
    oculusRadius: hole,
    lean,
    pool: { x: [centre[0] - 2.7, centre[0] + 2.7] as [number, number], z: [centre[1] - 2.7, centre[1] + 2.7] as [number, number] },
    island: [centre[0] - 1.1, centre[0] + 1.1, centre[1] - 1.1, centre[1] + 1.1] as [number, number, number, number],
    altar: [centre[0], altarTop, centre[1]] as [number, number, number],
    // The arch through the cistern's east wall (and the chamber's west wall behind it): x, z, its height to the cap.
    // (lintel: the band of stone over it, whose end shows in the chamber's wall as the corbels' do: sideChamber.ts)
    arch: { x: [HALL.x, centre[0] - inradius] as [number, number], z: [-1.5, 0.5] as [number, number], y: [0.7, 3.4] as [number, number], spring: 2.4, lintel: 0.3 },
    stela: { x: [centre[0] + inradius - 0.9, centre[0] + inradius - 0.55] as [number, number], z: [centre[1] - 0.55, centre[1] + 0.55] as [number, number], height: 2.6 }
  };
})();
// Port (levels, M4): the side chamber's layout as the game reads it (CISTERN.side), from its piece in the level file (the
// same numbers as SIDE for the shipped parameters; the Levels page moves it in place, ours/levelLive.ts). SIDE above stays
// the frozen code's.
const SIDE_LIVE = (() => {
  const l = cisternLevel as unknown as LevelFile;
  return sideLayout(sideParams(l.pieces.find((p) => p.kit === "special:side-chamber") as SpecialPiece | undefined), sunSlope(l));
})();
export const CISTERN = {
  walk: 0.7,
  // No water in the main room now; the only water is the side chamber's pool (`side`): `pool` and `water` are that, for
  // wading (ours/wading.ts, wakes.ts) and the room's sound; `channel` is kept, empty.
  water: 0.45,
  pool: SIDE_LIVE.pool,
  channel: { x: [0, 0] as [number, number], z: [0, 0] as [number, number] },
  side: SIDE_LIVE,
  // The hall's inner faces: x and z either side of the middle.
  hall: { x: HALL.x, z: HALL.z },
  // The roof, high: the gallery and its doorway stand clear under it, seen from the floor.
  roof: HALL.roof,
  // The oculus the sun comes down through onto the floor (its light lands on the lure: the hole is the lure's spot moved
  // up the sun to the roof), and a narrow gap where the roof has fallen in.
  oculus: holeOver(k(-0.2), k(-2.4), 1.2, 1.2, 0.7),
  collapse: holeOver(k(2.45), k(1.88), 0.7, 1.3, 0.7),
  // (User: more light.) A third hole, its shaft landing on the floor at the gallery's foot west of the middle, the
  // darkest part of the room before, and lighting up under the gallery's front.
  lightHole: holeOver(k(-4.9), k(-7.3), 0.75, 0.65, 0.7),
  // (User: something that almost lets you jump up.) A block of the fallen vault on the floor before the gallery, on the
  // left as you come in (west of the middle), in the third hole's light: its top 2.5 m over the floor, just past a jump and
  // a step up (1.61 + 0.36 m), and from its top the parapet is out of reach too. Portals take its faces.
  block: { x: [k(-6.1) - 0.95, k(-6.1) + 0.95] as [number, number], z: [k(-6.9) - 0.7, k(-6.9) + 0.7] as [number, number], top: 3.2 },
  // Where the power's portal lies flat on the floor: where the oculus's light falls on it, clear of everything (room for
  // a 0.6 m portal and more). `altar` is the same spot as index.tsx has asked for it (it drops the lure from 0.2 m west).
  lure: [k(-0.2), 0.7, k(-2.4)] as [number, number, number],
  altar: [k(-0.2) + 0.2, 0.7, k(-2.4)] as [number, number, number],
  // The gallery along the north wall (its floor, the face of its parapet): a balcony on a row of piers.
  gallery: { top: 4.4, front: k(-8.0), deck: 3.9, piers: [-10.5, -7.5, -4.5, -1.5, 1.5, 4.5, 7.5, 10.5].map(k) },
  // The doorway out of the gallery, off to the right as you come in; a slot in the roof over the gallery's edge throws a
  // patch of sun on its floor before it.
  door: { x: [k(7.8) - 1.3, k(7.8) + 1.3] as [number, number], y: [4.4, 8.0] as [number, number] },
  galleryHole: holeOver(k(7.8), k(-10.0), 1.4, 0.4, 4.4),
  // The two doorways, for the game's loop: `pos` the middle of the doorway's floor line on the room's inner wall face,
  // `normal` out of the room; the wall is 0.6 m thick, then a sill-stone 1.3 m deep, then the stair up to the daylight.
  exit: { pos: [k(7.8), 4.4, -HALL.z], normal: [0, 0, -1], width: 2.6, height: 3.6 } as Doorway,
  entry: { pos: [0, 0.7, HALL.z], normal: [0, 0, 1], width: 2.6, height: 3.6 } as Doorway,
  // The skirting's gap at the entry: from inside one pilaster's base to inside the other's (the shut slab's own skirting
  // fills it, cistern.ts), so no stub of it stands alone between a jamb and a base.
  entrySkirt: k(2.4) + 0.45 + 0.09 - 0.16,
  // The east aisle's roof, a ledge at the lintel's height over the south half of the aisle (from `ledgeFrom` in z).
  ledge: 4.8,
  ledgeFrom: k(3.05),
  // The shrine: a balcony high on the west wall (its top, its extent), with a pale panel on the wall behind it and a hole
  // in the roof over it.
  shrine: { top: 5.9, x: [-HALL.x, k(-10.9)] as [number, number], z: [k(2.0), k(7.3)] as [number, number] },
  shrineHole: holeOver(k(-11.6), k(4.6), 0.3, 0.3, 5.9),
  // (No pale "portal" panels now, user: every large wall takes a portal, so the walls are plain ashlar throughout.)
  // The arcades' piers (z of each), the gallery's parapet's top.
  piers: [-5.2, -1.4, 3.6, 8.6].map(k),
  parapet: 5.5
};
// In the side chamber's pool (the only water in the cistern now).
export const inPool = (x: number, z: number, margin = 0) => {
  const { pool } = CISTERN;
  return x > pool.x[0] - margin && x < pool.x[1] + margin && z > pool.z[0] - margin && z < pool.z[1] + margin;
};

// The side chamber's solid parts (see SIDE). None takes a portal.
function sideChamber(list: Box[]) {
  const S = SIDE;
  const W = CISTERN.walk;
  const [cx, cz] = S.centre;
  const R = S.inradius;
  const add = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, kind: Kind = "hidden") => {
    const b = box(x0, y0, z0, x1, y1, z1, kind);
    b.refuse = true;
    list.push(b);
    return b;
  };
  const [ax0, ax1] = S.arch.x;
  const [az0, az1] = S.arch.z;
  // The arch, a Maya corbel arch in dressed pale stone: its floor through the walls, straight jambs to the spring, then
  // four even steps in on each side to the capstone; on the hall's face, a pilaster either side and a lintel band over it
  // (a fret is cut on the wall over that: sideChamber.ts); the wall over it.
  add(ax0, -T, az0, ax1, W, az1, "floor");
  add(ax0, W, az0, ax1, S.arch.spring, az0 + 0.04, "accent");
  add(ax0, W, az1 - 0.04, ax1, S.arch.spring, az1, "accent");
  const steps = 4;
  const rise = (S.arch.y[1] - S.arch.spring) / steps;
  const inset = (az1 - az0 - 0.4) / 2 / steps;
  for (let i = 0; i < steps; i++) {
    const y0 = S.arch.spring + i * rise;
    add(ax0, y0, az0, ax1, y0 + rise, az0 + inset * (i + 1), "accent");
    add(ax0, y0, az1 - inset * (i + 1), ax1, y0 + rise, az1, "accent");
  }
  // (Z-fighting: the stone round the arch stops 2 cm short of the chamber's west wall, which sideChamber.ts draws in
  // that plane: flush with it, the two faces fought, in blocky patches of two textures, round the doorway. Only the arch's
  // own stones, inside its opening, run to the plane.)
  const shy = ax1 - 0.02;
  add(ax0, S.arch.y[1], az0, ax1, S.arch.y[1] + S.arch.lintel, az1, "accent");
  add(ax0, S.arch.y[1] + S.arch.lintel, az0, HALL.x + T, CISTERN.roof, az1, "block");
  add(HALL.x + T, S.arch.y[1] + S.arch.lintel, az0, shy, S.wallTop, az1, "block");
  add(ax0 - 0.07, W, az0 - 0.32, ax0, S.arch.y[1], az0, "accent");
  add(ax0 - 0.07, W, az1, ax0, S.arch.y[1], az1 + 0.32, "accent");
  add(ax0 - 0.07, S.arch.y[1], az0 - 0.32, ax0, S.arch.y[1] + 0.32, az1 + 0.32, "accent");
  add(HALL.x + T, 0, az0 - T, shy, S.wallTop, az0, "block");
  add(HALL.x + T, 0, az1, shy, S.wallTop, az1 + T, "block");
  // The floor round the pool, the pool's floor, the walls on the square round the octagon, and its four diagonal walls
  // as steps behind their faces.
  const pool: [number, number, number, number] = [S.pool.x[0], S.pool.x[1], S.pool.z[0], S.pool.z[1]];
  list.push(...pierced(cx - R, cx + R, cz - R, cz + R, -T, W, [pool], "hidden").map((b) => ((b.refuse = true), b)));
  add(S.pool.x[0], -T, S.pool.z[0], S.pool.x[1], 0, S.pool.z[1], "floor");
  add(cx - R - T, 0, cz - R, cx - R, S.wallTop, az0);
  add(cx - R - T, 0, az1, cx - R, S.wallTop, cz + R);
  add(cx + R, 0, cz - R - T, cx + R + T, S.wallTop, cz + R + T);
  add(cx - R - T, 0, cz - R - T, cx + R, S.wallTop, cz - R);
  add(cx - R - T, 0, cz + R, cx + R, S.wallTop, cz + R + T);
  const half = R * Math.tan(Math.PI / 8);
  const n = 6;
  for (const [sx, sz] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1]
  ]) {
    for (let i = 0; i < n; i++) {
      const xa = half + ((R - half) * i) / n;
      const xb = half + ((R - half) * (i + 1)) / n;
      const za = R + half - (xa + xb) / 2;
      const [x0, x1] = [cx + sx * xa, cx + sx * R].sort((p, q) => p - q);
      const [z0, z1] = [cz + sz * za, cz + sz * R].sort((p, q) => p - q);
      add(x0, 0, z0, x1, S.wallTop, z1);
    }
  }
  // The island (a step up onto it from the water, another from the walk down into the pool), the altar on it.
  const [ix0, ix1, iz0, iz1] = S.island;
  add(ix0, -T, iz0, ix1, W, iz1, "accent");
  add(ix0 - 0.45, 0, cz - 0.5, ix0, 0.35, cz + 0.5, "accent");
  add(S.pool.x[0], 0, cz - 0.8, S.pool.x[0] + 0.45, 0.35, cz + 0.8, "accent");
  add(cx - 0.65, W, cz - 0.4, cx + 0.65, S.altar[1], cz + 0.4);
  // The stela facing the arch across the water.
  add(S.stela.x[0], W, S.stela.z[0], S.stela.x[1], W + S.stela.height, S.stela.z[1]);
}

// Outside a doorway: the sill-stone, a stair of twelve steps up 2.4 m to the ground beyond, cheek walls either side.
// `face` is the room's inner wall face (z), `out` which way is outside (+1 south, -1 north). Solid, so you can walk out;
// none of it takes a portal.
export const OUTSIDE = { sill: 1.3, run: 4.1, rise: 2.4, steps: 12, ground: 16 };
function outside(d: Doorway, list: Box[]) {
  const [cx, y0, face] = d.pos;
  const out = d.normal[2];
  const x0 = cx - d.width / 2;
  const x1 = cx + d.width / 2;
  const y1 = y0 + d.height;
  const at = (a: number, b: number): [number, number] => [face + out * a, face + out * b];
  const add = (xa: number, ya: number, da: number, xb: number, yb: number, db: number, kind: Kind) => {
    const [za, zb] = at(da, db);
    const b = box(xa, ya, za, xb, yb, zb, kind);
    b.refuse = true;
    list.push(b);
  };
  const { sill, run, rise, steps, ground } = OUTSIDE;
  add(x0 - 0.2, y0 - 0.5, T, x1 + 0.2, y0, T + sill, "accent");
  for (let i = 0; i < steps; i++) add(x0 - 0.2, y0 - 0.5, T + sill + (run * i) / steps, x1 + 0.2, y0 + (rise * (i + 1)) / steps, T + sill + (run * (i + 1)) / steps, "accent");
  add(x0 - 3, y0 + rise - 0.6, T + sill + run, x1 + 3, y0 + rise, T + sill + run + ground, "accent");
  for (const [a, b] of [
    [x0 - 0.8, x0 - 0.2],
    [x1 + 0.2, x1 + 0.8]
  ]) {
    add(a, y0 - 0.5, T, b, y1 + 1.2, T + sill + run * 0.5, "wall");
    add(a, y0 - 0.5, T + sill + run * 0.5, b, y0 + rise + 1.4, T + sill + run + 0.4, "wall");
  }
}

// A cistern-sanctuary under a temple, dry now, its roof held up by two arcades of heavy piers: a level paved floor, and
// the late sun coming down through an oculus onto it in one gold shaft; a second, thinner blade
// through a gap where the roof has fallen in. A gallery along the north wall on a row of piers, out of reach but for a
// portal, a cold brazier's embers still glowing on it, and a doorway out to the open sky. Roots and ivy come down through
// the holes in the roof.
// Port (levels, M1): FROZEN. The cistern as it was written in code, kept as the reference the level file was dumped
// from (port/tools/levelDump.ts) and is checked against (test/level.ts): the game builds the cistern from the file
// (CISTERN_ROOM below). Change the level in its file or on the Levels page, not here.
export const cisternFromCode = (): Room => {
  const { x, z } = HALL;
  const C = CISTERN;
  const h = C.roof;
  const W = C.walk;
  const G = C.gallery.front;
  // The floor, level throughout (cut deep, so a portal in it has depth to fall into).
  const boxes: Box[] = [box(-x, -T, -z, x, W, z, "floor")];
  // The roof, pierced by the oculus and the collapse.
  boxes.push(...pierced(-x - T, x + T, -z - T, z + T, h, h + T, [C.oculus, C.collapse, C.shrineHole, C.galleryHole, C.lightHole], "wall"));
  // The walls: the north one with the doorway out of the gallery, the south one with the doorway in. (The north wall's
  // foot in two, at the gallery's deck: a portal under the gallery stays under it.)
  const [dx0, dx1] = C.door.x;
  const [dy0, dy1] = C.door.y;
  const E = C.entry;
  const [ex0, ex1] = [E.pos[0] - E.width / 2, E.pos[0] + E.width / 2];
  const ey1 = E.pos[1] + E.height;
  boxes.push(
    box(-x - T, 0, -z - T, -x, h, z + T, "wall"),
    // (The east wall cut by the side chamber's arch: its sides to the roof, under its floor; sideChamber() the rest.)
    box(x, 0, -z - T, x + T, h, SIDE.arch.z[0], "wall"),
    box(x, 0, SIDE.arch.z[1], x + T, h, z + T, "wall"),
    box(x, 0, SIDE.arch.z[0], x + T, -T + W, SIDE.arch.z[1], "wall"),
    // (Threshold, user, image 9: "incredibly sudden".) Under each doorway the wall's course was the doorway's floor, in
    // the wall's stone, where it meets the gallery's deck (its stone) at the wall's face. It is the deck's stone now, on
    // both sides of the loop, so the floor runs on through the door as one. (Most of the step was grime: grime.ts.)
    box(-x, 0, z, ex0, W, z + T, "wall"),
    box(ex0, 0, z, ex1, W, z + T, "accent"),
    box(ex1, 0, z, x, W, z + T, "wall"),
    box(-x, W, z, ex0, h, z + T, "wall"),
    box(ex1, W, z, x, h, z + T, "wall"),
    box(ex0, ey1, z, ex1, h, z + T, "wall"),
    box(-x, 0, -z - T, x, C.gallery.deck, -z, "wall"),
    box(-x, C.gallery.deck, -z - T, dx0, dy0, -z, "wall"),
    box(dx0, C.gallery.deck, -z - T, dx1, dy0, -z, "accent"),
    box(dx1, C.gallery.deck, -z - T, x, dy0, -z, "wall"),
    box(-x, dy1, -z - T, x, h, -z, "wall"),
    box(-x, dy0, -z - T, dx0, dy1, -z, "wall"),
    box(dx1, dy0, -z - T, x, dy1, -z, "wall")
  );
  // (User, round 4: the walls want depth.) Pilasters up the walls in bays, a cornice under the roof. Each wall is cut into
  // its bays at the pilasters' edges (the part behind a pilaster its own box), and its top 0.5 m under the cornice its own
  // band, so a portal on a wall stays inside its bay, clear of the stonework standing out in front of it.
  {
    const P = 0.45; // a pilaster's half width
    const D = 0.3; // how far it stands out
    const corniceAt = h - 0.5;
    const along = (b: Box) => (b.max.x - b.min.x > b.max.z - b.min.z ? 0 : 2);
    const split = (b: Box, at: number[]) => {
      const a = along(b);
      const lo = b.min.getComponent(a);
      const hi = b.max.getComponent(a);
      const cuts = at.flatMap((c) => [c - P, c + P]).filter((c) => c > lo + 0.01 && c < hi - 0.01).sort((p, q) => p - q);
      const edges = [lo, ...cuts, hi];
      return edges.slice(1).map((e, i) => {
        const nb = box(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, b.kind);
        nb.min.setComponent(a, edges[i]);
        nb.max.setComponent(a, e);
        return nb;
      });
    };
    const westAt = [-5.2, -1.4, 8.6].map(k);
    const eastAt = [-5.2, 3.6, 8.6].map(k);
    const southAt = [-7.5, -2.4, 2.4, 7.5].map(k);
    const northAt = [-10.2, -4.4, 1.2].map(k);
    const plan: [(b: Box) => boolean, number[]][] = [
      [(b) => b.max.x <= -x + 1e-3 && b.max.y > 2, westAt],
      [(b) => b.min.x >= x - 1e-3 && b.min.x < x + T && b.max.y > 2 && b.max.z > -z - T && b.min.z < z + T, eastAt],
      [(b) => b.min.z >= z - 1e-3 && b.min.z < z + T && b.min.y >= W - 1e-3 && b.max.y > 2, southAt],
      [(b) => b.max.z <= -z + 1e-3 && b.min.z > -z - T - 0.01 && b.min.y >= dy0 - 1e-3, northAt]
    ];
    const walls = boxes.splice(0, boxes.length).flatMap((b) => {
      if (b.kind !== "wall") return [b];
      const rule = plan.find(([test]) => test(b));
      return rule ? split(b, rule[1]) : [b];
    });
    // the band under the cornice its own box
    boxes.push(
      ...walls.flatMap((b) => {
        if (b.kind !== "wall" || Math.abs(b.max.y - h) > 1e-3 || b.min.y > corniceAt - 1 || b.max.y - b.min.y < 1) return [b];
        const top = box(b.min.x, corniceAt, b.min.z, b.max.x, b.max.y, b.max.z, "wall");
        b.max.y = corniceAt;
        return [b, top];
      })
    );
    // the pilasters: a shaft, a base and a capital, standing on the floor (or the gallery, over it on the north wall)
    const pilaster = (axis: 0 | 2, face: number, inward: number, c: number, y0: number) => {
      const o = face + inward * D;
      const shaft = axis === 0 ? box(c - P, y0, face, c + P, corniceAt, o, "accent") : box(face, y0, c - P, o, corniceAt, c + P, "accent");
      const wide = (lo: number, hi: number, grow: number, out: number) =>
        axis === 0 ? box(c - P - grow, lo, face, c + P + grow, hi, face + inward * (D + out), "accent") : box(face, lo, c - P - grow, face + inward * (D + out), hi, c + P + grow, "accent");
      boxes.push(shaft, wide(y0, y0 + 0.42, 0.09, 0.09), wide(corniceAt - 0.36, corniceAt, 0.07, 0.07));
    };
    for (const c of westAt) pilaster(2, -x, 1, c, W);
    for (const c of eastAt) pilaster(2, x, -1, c, W);
    for (const c of southAt) pilaster(0, z, -1, c, W);
    for (const c of northAt) pilaster(0, -z, 1, c, C.gallery.top);
    // the cornice, round the four walls (cut at the east wall's side-chamber arch? no: it runs high over it)
    boxes.push(
      box(-x, corniceAt, -z, -x + 0.24, corniceAt + 0.26, z, "trim"),
      box(x - 0.24, corniceAt, -z, x, corniceAt + 0.26, z, "trim"),
      box(-x, corniceAt, z - 0.24, x, corniceAt + 0.26, z, "trim"),
      box(-x, corniceAt, -z, x, corniceAt + 0.26, -z + 0.24, "trim")
    );
  }
  outside(C.exit, boxes);
  outside(C.entry, boxes);
  sideChamber(boxes);
  // The slab that shuts the entry: drawn and moved by cistern.ts (setEntryDoor), slid sideways into the wall to open; the
  // game makes this box solid or passable by its tag. Its face a hair behind the wall's, so shut it reads as wall.
  {
    const b = box(ex0, W, z + 0.01, ex1, ey1, z + 0.56, "hidden");
    b.tag = "entryDoor";
    boxes.push(b);
  }
  // The gallery: a deck along the north wall, its front on a beam carried by a row of piers, open floor under it; a lip
  // and a parapet along its edge.
  boxes.push(box(-x, C.gallery.deck, -z, x, C.gallery.top, G, "accent"), box(-x, C.gallery.deck - 0.4, G - 0.55, x, C.gallery.deck, G, "accent"));
  for (const px of C.gallery.piers) boxes.push(box(px - 0.3, W, G - 0.6, px + 0.3, C.gallery.deck - 0.4, G - 0.05, "accent"), box(px - 0.4, W, G - 0.7, px + 0.4, W + 0.3, G + 0.05, "accent"));
  // (User: the gallery's ceiling.) Under the deck, a stone lintel from each pier back to the wall, the deck's slabs laid
  // across them; over the gallery, beams across under the roof from the north wall to the deck's edge (clear of the
  // doorway and the slot of sky before it).
  for (const px of C.gallery.piers) boxes.push(box(px - 0.22, C.gallery.deck - 0.36, -z, px + 0.22, C.gallery.deck, G - 0.55, "accent"));
  for (const bx of [-10.5, -7.5, -4.5, -1.5, 1.5, 4.5].map(k)) boxes.push(box(bx - 0.24, h - 0.55, -z, bx + 0.24, h, G, "accent"));
  // (No lip along the deck's edge now: from the fallen block it would be a foothold up to the parapet.)
  boxes.push(box(-x, C.gallery.top, G - 0.35, x, C.parapet, G, "accent"));
  // The fallen block before the gallery.
  boxes.push(box(C.block.x[0], W, C.block.z[0], C.block.x[1], C.block.top, C.block.z[1], "accent"));
  // The arcades. West: three piers standing the full height to the roof, the beams resting on them; the aisle behind
  // open to the roof, the shrine's balcony high on its wall. East: the north pier full height, the other two under a
  // lintel, and the aisle's roof behind the lintel a ledge over the south half of the aisle.
  for (const s of [-1, 1]) {
    const [a, b] = [s * k(8.25), s * k(9.15)].sort((p, q) => p - q);
    for (const c of C.piers) {
      const full = s < 0 || c < C.ledgeFrom;
      boxes.push(box(a, W, c - 0.45, b, full ? h : 3.85, c + 0.45, "accent"));
      boxes.push(box(a - 0.1, W, c - 0.55, b + 0.1, W + 0.38, c + 0.55, "accent"));
      if (!full) boxes.push(box(a - 0.1, 3.85, c - 0.55, b + 0.1, 4.1, c + 0.55, "accent"));
    }
  }
  boxes.push(box(k(8.15), 4.1, C.ledgeFrom, k(9.25), C.ledge, z, "accent"), box(k(9.25), 4.4, C.ledgeFrom, x, C.ledge, z, "block"));
  // The shrine: a balcony on corbels, a low parapet round it, a plinth on it; the pale panel behind it.
  {
    const { top, x: sx, z: sz } = C.shrine;
    boxes.push(box(sx[0], top - 0.4, sz[0], sx[1], top, sz[1], "accent"));
    for (const c of [2.6, 4.65, 6.7].map(k)) boxes.push(box(sx[0], top - 1.0, c - 0.2, sx[0] + 0.7, top - 0.4, c + 0.2, "block"));
    boxes.push(box(sx[1] - 0.2, top, sz[0], sx[1], top + 0.5, sz[1], "accent"), box(sx[0], top, sz[0], sx[1] - 0.2, top + 0.5, sz[0] + 0.2, "accent"), box(sx[0], top, sz[1] - 0.2, sx[1] - 0.2, top + 0.5, sz[1], "accent"));
    boxes.push(box(sx[0] + 0.25, top, k(4.65) - 0.3, sx[0] + 0.85, top + 0.55, k(4.65) + 0.3, "block"));
  }
  // Beams across the nave, between the holes in the roof, resting on the west piers (none in front of the gallery, which
  // stands clear to the roof).
  // (their ends 10 cm into the piers, not flush with the piers' faces: z-fighting)
  for (const c of C.piers.slice(1)) boxes.push(box(k(-9.15) + 0.1, h - 0.6, c - 0.26, x, h, c + 0.26, "accent"));
  // Skirting stones along the foot of the walls (broken by the entry).
  boxes.push(
    box(-x, W, -z, -x + 0.08, W + 0.16, z, "trim"),
    // (ending inside the arch's pilasters, not flush with their sides: z-fighting)
    box(x - 0.08, W, -z, x, W + 0.16, SIDE.arch.z[0] - 0.16, "trim"),
    box(x - 0.08, W, SIDE.arch.z[1] + 0.16, x, W + 0.16, z, "trim"),
    box(-x, W, -z, x, W + 0.16, -z + 0.08, "trim"),
    // (by the entry, from inside the pilasters' bases either side of it: run on to the jambs, its last 26 cm stood alone
    // between jamb and base, a small dark block at the doorway's foot, seen through the top door: user, "end door")
    box(-x, W, z - 0.14, -C.entrySkirt, W + 0.16, z - 0.06, "trim"),
    box(C.entrySkirt, W, z - 0.14, x, W + 0.16, z - 0.06, "trim")
  );
  // Portals take every large face (user: you must be able to try them out, and get up to the door in more than one way):
  // the walls, the roof and the aisle's roof, the gallery's deck (on it and under it), the piers, the floor
  // and the block. Only the small or special parts refuse them: the shrine's corbels and plinth, the skirting, and
  // everything outside the doorways. Faces too small for one (a parapet's face, a lintel's) refuse them anyway. (The
  // entry's slab takes one while it's shut, as the wall it passes for: playtest 2. ours/doorLoop.ts refuses it open.)
  const ledgeRoof = boxes.find((b) => b.kind === "block" && b.min.y === 4.4 && b.max.y === C.ledge);
  for (const b of boxes) if ((b.kind === "block" && b !== ledgeRoof) || b.kind === "trim" || (b.kind === "hidden" && b.tag !== "entryDoor") || (b.kind === "floor" && b.max.y <= 0.01)) b.refuse = true;
  // A portal low on a wall or a pier sits down on the floor it stands on, to walk into (the floor, or the gallery's deck).
  for (const b of boxes) {
    if (b.refuse || (b.kind !== "wall" && b.kind !== "accent")) continue;
    if ((b.min.y < 0.01 || Math.abs(b.min.y - W) < 0.01) && b.max.y > 2) b.floorAt = W;
    else if (Math.abs(b.min.y - C.gallery.top) < 0.01 && b.max.z <= -z + 0.07 && b.max.y > 6) b.floorAt = C.gallery.top;
  }
  const [ox0, ox1, oz0, oz1] = C.oculus;
  const [cx0, cx1, cz0, cz1] = C.collapse;
  return {
    name: "cistern",
    label: "Cistern",
    style: "cistern",
    boxes,
    // (Out east to take in the side chamber.)
    inside: { min: new THREE.Vector3(-x, 0, -z), max: new THREE.Vector3(SIDE.centre[0] + SIDE.inradius, h, z) },
    // (The entry is no opening here: its slab shuts it, and a shaft of sun through a shut door would show.)
    openings: [
      { axis: 1, at: h, u: [ox0, ox1], v: [oz0, oz1] },
      { axis: 1, at: h, u: [cx0, cx1], v: [cz0, cz1] },
      { axis: 1, at: h, u: [C.shrineHole[0], C.shrineHole[1]], v: [C.shrineHole[2], C.shrineHole[3]] },
      { axis: 1, at: h, u: [C.galleryHole[0], C.galleryHole[1]], v: [C.galleryHole[2], C.galleryHole[3]] },
      { axis: 1, at: h, u: [C.lightHole[0], C.lightHole[1]], v: [C.lightHole[2], C.lightHole[3]] },
      // The side chamber's oculus, given where its beam crosses the roof's height (the room's openings all lie in it, and
      // the pool's reflection looks for the sky there): the hole moved up the sun from the crown to the roof.
      (() => {
        const [o0, o1, o2, o3] = SIDE.oculus;
        const up = h - SIDE.crown;
        return { axis: 1 as const, at: h, u: [o0 + 0.22 * up, o1 + 0.22 * up] as [number, number], v: [o2 + 0.34 * up, o3 + 0.34 * up] as [number, number] };
      })(),
      { axis: 2, at: -z, u: [dx0, dx1], v: [dy0, dy1] }
    ],
    sun: { dir: new THREE.Vector3(0.22, 1, 0.34).normalize(), colour: "#ffcf96", intensity: 10, soft: 0.55 },
    // (Polish review: cooler shade, less uniformly sepia; the shafts stay gold.)
    // (Coordinator, round 4: at twice the size the far half and the corners fell into black: a little more fill, warmer
    // off the floor, and more light off each patch the sun lands on.)
    fill: { sky: "#8aa4b4", ground: "#5a4a36", intensity: 0.74 },
    // (Playtest 6, 7: hung low over the floor, the bounce and the lamps each made a hot white disc under them. Now each
    // hangs higher, as the light off a lit patch would come from all of it: a far lower peak, about the same reach.)
    bounce: { pos: [k(-0.2), 4.2, k(-2.4)], colour: "#efd9c2", intensity: 57 },
    // A little warmth off the floor where the collapse's blade lands; the daylight off the gallery's floor by the door
    // (no brazier now: user).
    // In the side chamber (a low fill, the shaft about 6-8 times brighter): the gold off the lit altar, the shaft's
    // light thrown back up the vault, and a cool glow off the water up the walls. (Coordinator, altar room: the vault's
    // lamp was the sky's blue, hung inside the vault, and every course's face toward it read as a blue band. It is the
    // bounce off the altar and the lit air now, warm, from below the first course: the vault the same stone as its walls.)
    lamps: [
      { pos: [k(2.4), 3.0, k(1.9)], colour: "#ffc890", intensity: 12.8 },
      // and off the third hole's patch, on and round the fallen block (a pace east of it, so its face isn't a hot spot)
      { pos: [k(-4.5) + 1.04, 2.4, k(-6.4)], colour: "#ffc890", intensity: 8 },
      { pos: [k(7.0), 6.6, k(-10.0)], colour: "#ffd9ad", intensity: 10.6 },
      { pos: [SIDE.altar[0] - 0.2, SIDE.altar[1] + 0.7, SIDE.altar[2] - 0.2], colour: "#ffcb8e", intensity: 6 },
      { pos: [SIDE.centre[0] - 0.4, SIDE.wallTop - 0.3, SIDE.centre[1] - 0.6], colour: "#f2cfa2", intensity: 4 },
      // (Under the water's surface, as the old teal lamp was: it lights the walls round the pool, not the water.)
      { pos: [SIDE.centre[0] + 1.2, 0.15, SIDE.centre[1] - 1.4], colour: "#86b6c2", intensity: 2.5 }
    ],
    sconces: [],
    sky: { low: "#ffd6a2", high: "#88aedc", glow: 2.0 },
    shafts: { colour: "#ffd49a", strength: 0.95 },
    air: { tint: "#5f6a5c", amount: 0.055 },
    // (Underground: hardly a breath of air. The ivy and grass swaying sub-pixel read as sparkle.)
    wind: 0.03,
    beds: [],
    trees: [],
    exposure: 1.28,
    // Just inside the entry, facing north into the room, its door shut behind you.
    start: { feet: [0, W, HALL.z - 1.0], yaw: 0 },
    shadowReach: 24
  };
};

// The court's flagstones (drawn in room.tsx's floor, grass grown in their joints by plants.ts): rows 72 cm deep along z,
// each row cut into flags of its own length, staggered by its own shift. The same hash on the GPU (sin to 43758.5453)
// keeps the two in step.
export const FLAG_ROW = 0.72;
const flagHash = (n: number, k: number) => {
  const s = Math.sin(n * k) * 43758.5453;
  return s - Math.floor(s);
};
export const flagRow = (row: number) => {
  const length = 0.65 + 0.55 * flagHash(row, 12.9898);
  return { length, shift: flagHash(row, 78.233) * length };
};
// The nearest joint to a point: across the rows (`alongX`, a joint running along x) or between two flags in its row.
export function flagJoint(x: number, z: number, alongX: boolean): [number, number] {
  if (alongX) return [x, Math.round(z / FLAG_ROW) * FLAG_ROW];
  const { length, shift } = flagRow(Math.floor(z / FLAG_ROW));
  return [Math.round((x + shift) / length) * length - shift, z];
}

// Port (levels, the studio): a room's style, the look its code draws it in: the level's `style`, else its name. A new
// level in the cistern's style is drawn as the cistern is (room.tsx, fx.tsx, doorAir.ts, wading.ts, the cistern's sound);
// what belongs to the cistern itself (its side chamber, its door loop, its dressing) goes by what the level holds
// (ours/levelLive.ts levelHas), never by a name.
export const styleOf = (r: { name: string; style?: string }) => r.style ?? r.name;
// The style of the room called `name` (the level in play, or one of the game's own rooms by its name).
export const styleNamed = (name: string) => (name === CISTERN_ROOM.name ? styleOf(CISTERN_ROOM) : name);

export const ROOMS: Room[] = [hall(), gallery(), night(), court()];
// Port (memory): the rooms a visit builds: a level (the cistern, the stair hall) alone, or else the hall's rooms.
export const roomsBuilt = (extra?: Room[]): Room[] => (extra?.length ? [...extra] : [...ROOMS]);
// A room built on its own, outside the game's list (a level being made): shown by passing it to Rooms, SunShafts and
// Motes as `extra`, and set as the room with `room.current = CISTERN_ROOM`.
// Port (levels, M1): built from levels/cistern.level.json; its special pieces' code here.
// Port (levels, M4): the side chamber from its piece's parameters (ours/sideChamberKit.ts; sideChamber() above is the
// frozen reference).
export const LEVEL_SPECIALS: Specials = { "side-chamber": sideChamberSpecial };
export const CISTERN_ROOM = roomFromLevel(cisternLevel as unknown as LevelFile, LEVEL_SPECIALS);

// ---- The Stair Hall: the room after the cistern (the approved greybox, scratchpad/blockout, is the layout) ----------

// An L: a long low-lit nave (18 × 7 m) you come into at its west end through a low passage from the cistern, and a tall
// stair hall (12 × 7 m) turning north off its east half; the north-west corner solid masonry. The grand stair that climbed
// the stair hall's east side to the door landing has fallen with the pier that held its upper flight: its rubble climbs
// to a broken half-landing, two metres short of the landing and too low. On an island in the nave's pool, under an
// oculus, a stone disc: stand on it and the door up on the landing slides open, and shuts five seconds after you step
// off. Portals take only the pale limestone: a slab by the disc and a panel beside the door are the way; two more pale
// panels (the shrine high on the masonry, a lit niche over the way in) lead nowhere.
export const STAIRHALL = {
  walk: 0.7,
  water: 0.45,
  roof: 8,
  nave: { x0: -9, x1: 9, z0: -1, z1: 6 },
  arm: { x0: -3, x1: 9, z0: -8, z1: -1 },
  landing: { top: 4.4, front: -5.6 },
  door: { x0: 2.6, x1: 4.8, y0: 4.4, y1: 7.4 },
  disc: { x: -3.2, z: 0.7, r: 1.25 },
  // The water: rectangles of it (x0, x1, z0, z1), the pool's floor under them at 0.
  pool: [
    [-6.4, 0.6, -1.0, 3.6],
    [0.6, 3.0, -0.4, 2.8],
    [-3.2, 0.0, 3.6, 4.6],
    [-6.0, -4.6, 3.6, 4.4],
    [-3.0, 3.6, -5.6, -1.0]
  ] as [number, number, number, number][],
  oculus: [-3.6, -1.9, 0.4, 2.1] as [number, number, number, number],
  collapse: [5.0, 8.6, -4.0, 0.0] as [number, number, number, number],
  shrineHole: [-8.2, -7.4, -0.6, 0.4] as [number, number, number, number],
  // The way (portal A, portal B) and the decoys.
  slab: [-5.3, -5.0, 0.7, 3.6, -0.3, 1.7],
  panel: [-1.4, 0.6, 4.5, 7.4],
  altar: [-1.5, 1.3, -0.15] as [number, number, number],
  // The stepping-stone drums (x, z, radius, top), the tilted slab (x0, x1, z0, z1, low, high), the colossal head.
  drums: [
    [-1.4, 4.15, 0.45, 0.62],
    [-2.3, 3.2, 0.47, 0.6],
    [-1.7, 2.25, 0.4, 0.64]
  ] as [number, number, number, number][],
  tilt: [-6.0, -4.6, 2.6, 5.4, 0.3, 1.15],
  head: [5.3, 1.35, 4.1] as [number, number, number],
  start: { feet: [-8.3, 0.7, 4.6] as [number, number, number], yaw: -Math.PI / 2 }
};
export const inStairPool = (x: number, z: number, margin = 0) => STAIRHALL.pool.some(([a, b, c, d]) => x > a - margin && x < b + margin && z > c - margin && z < d + margin);

const stairhall = (): Room => {
  const S = STAIRHALL;
  const W = S.walk;
  const R = S.roof;
  const { nave, arm, landing: L, door: D } = S;
  const boxes: Box[] = [];
  const add = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, kind: Kind, o: { seeThrough?: boolean } = {}) => {
    const b = box(x0, y0, z0, x1, y1, z1, kind);
    if (o.seeThrough) b.seeThrough = true;
    boxes.push(b);
    return b;
  };
  // The pool's floor, and the walk round the water (cut deep, as the cistern's, so a portal could have depth under it).
  add(-9, -T, -8, 9, 0, 6, "floor");
  boxes.push(...pierced(nave.x0, nave.x1, nave.z0, nave.z1, -T, W, S.pool, "floor"));
  boxes.push(...pierced(arm.x0, arm.x1, L.front, arm.z0 + 7, -T, W, S.pool, "floor"));
  // The solid north-west mass, the outer walls, the roof (the oculus over the disc, the collapse over the stair, a slot
  // over the shrine).
  add(-9 - T, 0, -8 - T, arm.x0, R + T, nave.z0, "wall");
  add(-9 - T, 0, nave.z0, -9, R + T, 3.8, "wall");
  add(-9 - T, 0, 5.4, -9, R + T, 6 + T, "wall");
  add(-9 - T, 0, 3.8, -9, W, 5.4, "wall");
  add(-9 - T, 2.9, 3.8, -9, R + T, 5.4, "wall");
  add(9, 0, -8 - T, 9 + T, R + T, 6 + T, "wall");
  add(-9, 0, 6, 9, R + T, 6 + T, "wall");
  add(arm.x0, 0, -8 - T, D.x0, R, -8, "wall");
  add(D.x1, 0, -8 - T, 9, R, -8, "wall");
  add(D.x0, 0, -8 - T, D.x1, D.y0, -8, "wall");
  add(D.x0, D.y1, -8 - T, D.x1, R, -8, "wall");
  boxes.push(...pierced(arm.x0, 9 + T, -8 - T, nave.z0, R, R + T, [S.collapse], "wall"));
  boxes.push(...pierced(-9 - T, 9 + T, nave.z0, 6 + T, R, R + T, [S.oculus, S.shrineHole], "wall"));
  // The way in: a low passage from the cistern through the west wall.
  add(-11.5, 0.1, 3.8, -9, W, 5.4, "floor");
  add(-11.5, 2.9, 3.6, -9, 3.5, 5.6, "wall");
  add(-11.5, W, 3.4, -9, 2.9, 3.8, "wall");
  add(-11.5, W, 5.4, -9, 2.9, 5.8, "wall");
  add(-12.1, 0, 3.4, -11.5, 3.5, 5.8, "wall");
  // Outside the door: a sill-stone landing and the jambs of the opening onto the daylight; the housing the door rises into.
  add(D.x0 - 0.6, 3.8, -11.2, D.x1 + 0.6, D.y0, -8 - T, "wall");
  add(D.x0 - 0.6, D.y0, -11.2, D.x0, 7.8, -8 - T, "wall");
  add(D.x1, D.y0, -11.2, D.x1 + 0.6, 7.8, -8 - T, "wall");
  add(D.x0 - 0.6, D.y1, -11.2, D.x1 + 0.6, 7.8, -8 - T, "wall");
  add(D.x0 - 0.2, R + T, -8 - T, D.x1 + 0.2, 11, -8, "wall");
  // The door landing along the stair hall's north wall; its balustrade (solid to walk into, its posts no bar to a thrown
  // portal: they are drawn by stairhall.ts) and the stump where it went down with the stair.
  add(arm.x0, 0, -8, 9, L.top, L.front, "block");
  add(arm.x0, L.top, L.front - 0.15, 3.4, L.top + 1.0, L.front, "hidden", { seeThrough: true });
  add(3.9, L.top, L.front - 0.14, 4.02, L.top + 0.5, L.front - 0.02, "block");
  // The pale panel beside the door (portal B), and the door itself (a slab of stone, drawn and moved by stairhall.ts).
  add(S.panel[0], S.panel[2], -8, S.panel[1], S.panel[3], -7.94, "accent");
  add(D.x0, D.y0, -8.45, D.x1, D.y1, -8.15, "hidden");
  // Pilasters on the masonry's faces and the nave's south wall, standing full height: the building's rhythm.
  for (const x of [-6.6, 0.4, 6.4]) add(x - 0.4, W, 5.55, x + 0.4, R, 6, "block");
  add(-3.45, W, -7.0, -3, R, -6.2, "block");
  // The east arcade of the stair hall: the south pier stands; the one that carried the stair's upper flight is gone.
  add(4.9, W, -1.45, 5.7, R, -0.65, "block");
  // The island, the altar, the pale slab by the disc (portal A).
  add(-5.4, 0, -0.6, -1.0, W, 2.0, "floor");
  add(-1.8, W, -0.5, -1.2, 1.3, 0.2, "block");
  add(S.slab[0], S.slab[2], S.slab[4], S.slab[1], S.slab[3], S.slab[5], "accent");
  // Stepping stones: column drums standing in the water (drawn as drums by stairhall.ts).
  for (const [x, z, r, top] of S.drums) add(x - r * 0.86, 0, z - r * 0.86, x + r * 0.86, top, z + r * 0.86, "hidden");
  // The fallen pier: a narrow bridge from the east walk across the water to the island.
  add(-1.2, 0.35, 0.85, 3.6, 0.95, 1.45, "block");
  // The tilted slab by the way in, its high edge on the walk and its low edge sunk in the pool (stepped, for walking;
  // drawn as one slab).
  {
    const [x0, x1, z0, z1, lo, hi] = S.tilt;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const za = z1 - ((z1 - z0) * (i + 1)) / n;
      const zb = z1 - ((z1 - z0) * i) / n;
      add(x0, 0, za, x1, hi - ((hi - lo) * i) / n, zb, "hidden");
    }
  }
  // The landmark: a colossal head lying on its cheek at the nave's east end, facing the way in (drawn as a scan).
  add(4.0, W, 2.8, 6.6, 1.3, 5.4, "hidden");
  add(4.6, 1.3, 3.3, 6.2, 2.0, 5.0, "hidden");
  // The rubble climb: the fallen stair's flights and the pier's drums, from the nave's east end up to the broken
  // half-landing; a block fallen off its broken end, a drum rolled to the water's edge.
  add(6.8, W, 1.6, 8.2, 1.05, 3.0, "block");
  add(7.0, W, 0.3, 9.0, 1.7, 1.4, "hidden");
  add(5.8, W, -1.0, 7.0, 1.4, 0.4, "hidden");
  for (let i = 0; i < 4; i++) add(7.2, W, -0.6 - i * 0.25, 9.0, 1.85 + i * 0.05, -0.35 - i * 0.25, "block");
  add(6.4, W, -3.6, 9.0, 2.3, -1.6, "block");
  add(6.0, W, -4.2, 6.9, 1.15, -3.6, "block");
  add(3.8, W, -3.0, 4.8, 1.0, -2.0, "hidden");
  // The shrine: a balcony on the masonry's south face high over the pool, its cheek walls up to the roof, a balustrade, its
  // corbels, and a pale panel at its back (a decoy). The lit niche over the way in: a deep ledge with a lip, a pale panel at
  // its back (the other decoy).
  add(-8.6, 5.5, nave.z0, -5.2, 5.9, 0.6, "block");
  add(-9, 5.5, nave.z0, -8.6, R, 0.6, "block");
  add(-5.2, 5.5, nave.z0, -4.8, R, 0.6, "block");
  add(-8.6, 5.9, 0.45, -5.2, 6.65, 0.6, "hidden", { seeThrough: true });
  for (const x of [-8.0, -6.9, -5.8]) add(x - 0.2, 4.9, nave.z0, x + 0.2, 5.5, -0.3, "block");
  add(-7.9, 5.95, nave.z0, -5.9, 7.95, nave.z0 + 0.06, "accent");
  add(-4.4, 3.0, 4.2, -2.6, 3.4, 6, "block");
  add(-4.4, 3.4, 4.2, -2.6, 4.3, 4.35, "block");
  add(-4.4, 3.4, 4.35, -4.25, R, 6, "block");
  add(-2.75, 3.4, 4.35, -2.6, R, 6, "block");
  add(-4.25, 3.45, 5.94, -2.75, 5.85, 6, "accent");
  add(-4.25, 5.85, 5.9, -2.75, R, 6, "block");
  // Only the pale limestone takes a portal.
  for (const b of boxes) if (b.kind !== "accent") b.refuse = true;
  const [ox0, ox1, oz0, oz1] = S.oculus;
  const [cx0, cx1, cz0, cz1] = S.collapse;
  const [hx0, hx1, hz0, hz1] = S.shrineHole;
  return {
    name: "stairhall",
    label: "Stair Hall",
    boxes,
    inside: { min: new THREE.Vector3(-9, 0, -8), max: new THREE.Vector3(9, R, 6) },
    openings: [
      { axis: 1, at: R, u: [ox0, ox1], v: [oz0, oz1] },
      { axis: 1, at: R, u: [cx0, cx1], v: [cz0, cz1] },
      { axis: 1, at: R, u: [hx0, hx1], v: [hz0, hz1] },
      { axis: 2, at: -8, u: [D.x0, D.x1], v: [D.y0, D.y1] }
    ],
    // A higher sun than the cistern's, a little after noon: its shafts fall nearly straight down.
    sun: { dir: new THREE.Vector3(0.06, 1, 0.08).normalize(), colour: "#ffd8a0", intensity: 10.5, soft: 2 },
    fill: { sky: "#6a8293", ground: "#40382e", intensity: 0.46 },
    bounce: { pos: [-3.2, 1.6, 0.7], colour: "#ffbd80", intensity: 26 },
    // The daylight through the door (dark until it opens: stairhall.ts), and the warmth off the sunlit rubble.
    lamps: [
      { pos: [(D.x0 + D.x1) / 2, 6.0, -7.0], colour: "#ffe2b0", intensity: 0 },
      { pos: [7.4, 2.9, -2.2], colour: "#ffc480", intensity: 22 }
    ],
    sconces: [],
    sky: { low: "#ffe4bc", high: "#8fb2dc", glow: 2.2 },
    shafts: { colour: "#ffd9a2", strength: 1.1 },
    air: { tint: "#5c6668", amount: 0.06 },
    wind: 0.28,
    beds: [],
    trees: [],
    exposure: 1.2,
    start: S.start,
    shadowReach: 14.5
  };
};
// Built besides the game's rooms, not among them, as the cistern is.
export const STAIRHALL_ROOM = stairhall();
export const room = { current: ROOMS[0] };
export const setRoom = (name: string) => {
  room.current = ROOMS.find((r) => r.name === name) ?? ROOMS[0];
};

export type Hit = { point: THREE.Vector3; normal: THREE.Vector3; distance: number; box: number };

// The first box face along a ray, by slabs.
export function raycast(origin: THREE.Vector3, direction: THREE.Vector3, far = 80): Hit | null {
  let best: Hit | null = null;
  const boxes = room.current.boxes;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b.seeThrough) continue;
    let near = -Infinity;
    let farT = Infinity;
    let axisHit = -1;
    let sign = 0;
    for (let a = 0; a < 3; a++) {
      const o = origin.getComponent(a);
      const d = direction.getComponent(a);
      const lo = b.min.getComponent(a);
      const hi = b.max.getComponent(a);
      if (Math.abs(d) < 1e-9) {
        if (o < lo || o > hi) {
          near = Infinity;
          break;
        }
        continue;
      }
      let t0 = (lo - o) / d;
      let t1 = (hi - o) / d;
      let s = -1;
      if (t0 > t1) {
        [t0, t1] = [t1, t0];
        s = 1;
      }
      if (t0 > near) {
        near = t0;
        axisHit = a;
        sign = s;
      }
      farT = Math.min(farT, t1);
    }
    if (near > farT || near < 0 || near > far || axisHit < 0) continue;
    if (!best || near < best.distance) {
      const normal = new THREE.Vector3();
      normal.setComponent(axisHit, sign);
      best = { point: origin.clone().addScaledVector(direction, near), normal, distance: near, box: i };
    }
  }
  return best;
}

// The rectangle of a box's face that lies open to the room, for a portal to stay within.
export function faceBounds(hit: Hit) {
  const b = room.current.boxes[hit.box];
  const lo = b.min.clone().max(room.current.inside.min);
  const hi = b.max.clone().min(room.current.inside.max);
  return { lo, hi };
}

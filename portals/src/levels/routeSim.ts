// The cistern's portal routes, checked without a browser or a renderer: the game's own walking (simBody.ts, from
// src/29-portal/index.tsx: the same constants, movement.ts, the same axis-by-axis collision with stepping up, the same
// crossing of a portal's face) run in the cistern, with portals thrown by the game's own raycast and landing() from where a player
// would stand, aiming where they would. It was test/routes.ts; it is a generator now, so the same checks run in Node
// (test/routes.ts drives it to the end at once and prints them) and on the Levels page (src/levels/routes.tsx runs it
// against the level being edited, a slice at a time, and shows each check green or red, with the way it went).
//
// Each check yields a RouteCheck: its name, its group (the route it belongs to), pass or fail, the detail, and what the
// sim did since the check before (the throws, with where each portal landed, and the walk as lines of feet positions),
// so the page can show a route. Between checks it may yield null: a moment to give the page back (a long search).
import * as THREE from "three/webgpu";
import { CISTERN, inPool, raycast, room, type Room } from "../29-portal/world";
import { HALF, landing } from "../29-portal/portal";
import { arr, EYE, facing, makeBody, v3, type RouteThrow, type V3 } from "./simBody";

export type { RouteThrow, V3 };
export type RouteCheck = {
  n: number;
  name: string;
  group: string;
  ok: boolean;
  detail: string;
  // what the sim did for it: the throws (and the portals standing when it was checked), the walk (lines of feet), and
  // places worth a mark (the starts a "can't reach" search tried)
  throws: RouteThrow[];
  portals: { index: number; pos: V3; normal: V3; size: number }[];
  walk: V3[][];
  marks: V3[];
};
type Spots = typeof CISTERN;
export type RouteOpts = { room: Room; spots?: Spots; trace?: boolean; log?: (s: string) => void };

export function* routeChecks(o: RouteOpts): Generator<RouteCheck | null, RouteCheck[]> {
  const was = room.current;
  room.current = o.room;
  try {
    return yield* checks(o);
  } finally {
    room.current = was;
  }
}

function* checks(o: RouteOpts): Generator<RouteCheck | null, RouteCheck[]> {
  const C = o.spots ?? CISTERN;
  const ROOM = o.room;
  const TRACE = !!o.log;
  const log = o.log ?? (() => undefined);
  const tracing = o.trace !== false;

  // The body, its portals and the walking: simBody.ts (the game's own, shared with the recorded runs and the solver).
  const Bd = makeBody({ tracing });
  const { portals, state, tr, throwPortal, step, run, settle, reset, where, put } = Bd;

  const results: RouteCheck[] = [];
  let group = "";
  const check = (name: string, ok: boolean, detail = ""): RouteCheck => {
    const r: RouteCheck = {
      n: results.length + 1,
      name,
      group,
      ok,
      detail,
      throws: tr.throws,
      portals: portals.filter((p) => p.state === "locked").map((p) => ({ index: p.index, pos: arr(p.pos), normal: arr(p.normal), size: p.size })),
      walk: tr.walk.filter((s) => s.length > 1),
      marks: tr.marks
    };
    results.push(r);
    Bd.clearTrace();
    return r;
  };

  // ---- Out of reach: from each height, the next is beyond a running jump.
  // The best a jump can do: from every standing spot near the target, run at it and jump at the last moment. (Each try
  // gives the page a moment back; only the try that got there is kept for the page to show.)
  function* reachable(fromY: number, starts: THREE.Vector3[], targetTop: number, inTarget: (p: THREE.Vector3) => boolean): Generator<null, string> {
    for (const s of starts) {
      for (let a = 0; a < 16; a++) {
        tr.walk = [];
        tr.seg = null;
        put(s.x, fromY + 0.3, s.z);
        const yaw = (a / 16) * Math.PI * 2;
        let jumped = false;
        run(3, (t) => ({ ahead: 1, run: true, yaw, jump: t > 0.35 && !jumped && (jumped = true) }));
        if (state.feet.y > targetTop - 0.05 && inTarget(state.feet)) return `from ${s.toArray()} yaw ${yaw.toFixed(2)} reached ${where()}`;
        if (a % 4 === 3) yield null;
      }
    }
    tr.walk = [];
    tr.seg = null;
    if (tracing) tr.marks = starts.map((s) => [s.x, fromY, s.z] as V3);
    return "";
  }
  {
    group = "Out of reach";
    const onGallery = (p: THREE.Vector3) => p.z < C.gallery.front && p.y > C.gallery.top - 0.05;
    const onLedge = (p: THREE.Vector3) => p.x > 7.1 && p.z > C.ledgeFrom - 0.3 && p.y > C.ledge - 0.05;
    const onShrine = (p: THREE.Vector3) => p.x < C.shrine.x[1] + 0.3 && p.z > C.shrine.z[0] - 0.3 && p.z < C.shrine.z[1] + 0.3 && p.y > C.shrine.top - 0.05;
    const floorStarts = [v3(0.0, 0, -6.3), v3(4.9, 0, -6.39), v3(6.56, 0, 5.6), v3(6.48, 0, 1.22), v3(-6.48, 0, 3.68), v3(-9.54, 0, 4.02), v3(0.0, 0, -1.84), v3(-3.85, 0, -6.39)];
    { const r = yield* reachable(C.walk, floorStarts, C.gallery.top, onGallery); yield check("Gallery out of reach from the floor (running jumps)", !r, r); }
    { const r = yield* reachable(C.walk, floorStarts, C.ledge, onLedge); yield check("East ledge out of reach from the floor", !r, r); }
    { const r = yield* reachable(C.walk, floorStarts, C.shrine.top, onShrine); yield check("Shrine out of reach from the floor", !r, ""); }
    const galleryStarts = [v3(6.12, 0, -8.05), v3(10.5, 0, -8.05), v3(-10.5, 0, -8.05), v3(-6.12, 0, -8.05)];
    { const r = yield* reachable(C.gallery.top, galleryStarts, C.ledge, onLedge); yield check("East ledge out of reach from the gallery", !r, ""); }
    { const r = yield* reachable(C.gallery.top, galleryStarts, C.shrine.top, onShrine); yield check("Shrine out of reach from the gallery", !r, ""); }
    const parapetStarts = [v3(-10.5, 0, -7.16), v3(-7.35, 0, -7.16), v3(7.35, 0, -7.16), v3(10.5, 0, -7.16)];
    { const r = yield* reachable(C.parapet, parapetStarts, C.shrine.top, onShrine); yield check("Shrine out of reach from the parapet's top", !r, ""); }
    { const r = yield* reachable(C.parapet, parapetStarts, C.ledge, onLedge); yield check("East ledge out of reach from the parapet's top", !r, ""); }
    // The fallen block before the gallery (round 3): its top just past a jump from the floor round it, or from the piers'
    // bases nearby; and from its top, the gallery still out of reach.
    const B = C.block;
    const onBlock = (p: THREE.Vector3) => p.x > B.x[0] - 0.25 && p.x < B.x[1] + 0.25 && p.z > B.z[0] - 0.25 && p.z < B.z[1] + 0.25 && p.y > B.top - 0.05;
    // (On the west side now: these are mirrored from where it first stood.)
    const blockStarts = [v3(-5.29, 0, -4.73), v3(-3.81, 0, -6.04), v3(-5.38, 0, -6.91), v3(-6.87, 0, -6.12), v3(-6.69, 0, -4.73), v3(-4.16, 0, -4.2), v3(-6.43, 0, -7.17)];
    { const r = yield* reachable(C.walk, blockStarts, B.top, onBlock); yield check("The fallen block's top out of reach from the floor round it", !r, r); }
    const baseStarts = [v3(-7.61, 0, -4.55), v3(-7.61, 0, -4.9), v3(-7.17, 0, -4.55), v3(-6.56, 0, -7.09), v3(-3.94, 0, -7.09)];
    { const r = yield* reachable(C.walk + 0.38, baseStarts, B.top, onBlock); yield check("The fallen block's top out of reach from the piers' bases", !r, ""); }
    const topStarts = [v3(-5.34, 0, -6.04), v3(-4.68, 0, -6.48), v3(-5.99, 0, -6.48), v3(-5.34, 0, -5.6)];
    put((B.x[0] + B.x[1]) / 2, B.top + 0.3, (B.z[0] + B.z[1]) / 2);
    yield check("Standing on the block's top (set there)", onBlock(state.feet), where().join(","));
    { const r = yield* reachable(B.top, topStarts, C.gallery.top, onGallery); yield check("Gallery out of reach from the block's top", !r, r); }
    { const r = yield* reachable(B.top, topStarts, C.ledge, onLedge); yield check("East ledge out of reach from the block's top", !r, ""); }
    const ledgeStarts = [v3(7.61, 0, 3.0), v3(7.61, 0, 6.0), v3(7.61, 0, 9.3)];
    { const r = yield* reachable(C.ledge, ledgeStarts, C.shrine.top, onShrine); yield check("Shrine out of reach from the east ledge", !r, r); }
  }

  // ---- Surfaces: every large face takes a portal (walls, roof, the gallery's face); the small or special parts refuse one
  // (the masks' bosses, the drowned pool floor).
  {
    group = "Surfaces";
    reset();
    const eye = v3(0, C.walk + EYE, 9.2);
    const wall = throwPortal(0, eye, v3(C.hall.x, 2.5, -3.4)); // the east wall of the aisle (north of the side chamber's arch)
    yield check("The east wall takes a portal", wall.ok, JSON.stringify(wall));
    reset();
    const roof = throwPortal(0, eye, v3(-4.2, C.roof, 0.8));
    yield check("The roof takes a portal", roof.ok, JSON.stringify(roof));
    reset();
    const west = throwPortal(0, v3(-4.2, C.walk + EYE, 0.9), v3(-C.hall.x, 2.2, 1.2));
    yield check("The west wall takes a portal, sat down on the walk", west.ok && Math.abs((west.pos?.[1] ?? 0) - (C.walk + 0.06 + HALF.y * (west.size ?? 1))) < 0.05, JSON.stringify(west));
    reset();
    const under = throwPortal(0, v3(-3.0, C.walk + EYE, -3.0), v3(-3.0, 2.2, -C.hall.z));
    yield check("The north wall under the gallery takes a portal, kept under the deck", under.ok && (under.pos?.[1] ?? 9) + HALF.y * (under.size ?? 1) <= C.gallery.deck + 1e-3, JSON.stringify(under));
    reset();
    const deck = throwPortal(0, v3(-3.0, C.walk + 0.4, -8.6), v3(-3.0, C.gallery.deck, -9.8));
    yield check("The gallery's deck takes one from under it (a ceiling)", deck.ok, JSON.stringify(deck));
    reset();
    const north = throwPortal(0, eye, v3(-2.8, 6.6, -C.hall.z));
    yield check("The north wall over the gallery takes a portal, sat down on the gallery", north.ok && Math.abs((north.pos?.[1] ?? 0) - (C.gallery.top + 0.06 + HALF.y * (north.size ?? 1))) < 0.05, JSON.stringify(north));
    reset();
    const court = throwPortal(0, v3(0, C.walk + EYE, 3.6), v3(-3.5, C.walk, 0.7));
    yield check("The floor where the pool was takes one", court.ok, JSON.stringify(court));
    reset();
    const door = throwPortal(0, v3(0, C.walk + EYE, 7.0), v3(0, 2.0, C.hall.z));
    // (Playtest 2: shut, the slab passes for wall, and takes a portal as wall does: sat down on the floor, to walk into.)
    yield check("The entry's shut door takes one, as the wall it passes for", door.ok && Math.abs((door.pos?.[2] ?? 0) - C.hall.z) < 0.05 && (door.pos?.[1] ?? 9) - HALF.y * (door.size ?? 1) < C.walk + 0.1, JSON.stringify(door));
    reset();
    const block = throwPortal(0, v3(-6.1, C.walk + EYE, -1.2), v3(-6.1, 2.0, -6.2));
    yield check("The fallen block's face takes one", block.ok, JSON.stringify(block));
    reset();
    const panel = throwPortal(0, eye.clone().setZ(7.3), v3(-7.0, 2.1, C.hall.z));
    yield check("The south wall by the way in takes one", panel.ok, JSON.stringify(panel));
    reset();
  }

  // Walks from where you stand along the gallery to the doorway and out onto its sill: along the gallery's back, then in.
  const atDoor = () => state.feet.y > C.gallery.top - 0.05 && state.feet.z < -C.hall.z - 0.15 && state.feet.x > C.door.x[0] && state.feet.x < C.door.x[1];
  function toDoor() {
    const mid = (C.door.x[0] + C.door.x[1]) / 2;
    const legs = [v3(state.feet.x, 0, -8.6), v3(mid, 0, -8.6), v3(mid, 0, -C.hall.z - 1.6)];
    for (const leg of legs) run(8, () => ({ ahead: 1, yaw: facing(state.feet, leg) }), () => Math.hypot(state.feet.x - leg.x, state.feet.z - leg.z) < 0.3 || atDoor());
    settle();
    return atDoor();
  }

  // ---- Route 1, to the gallery: from the start, the pale panel over the gallery shows over its parapet; a portal there,
  // its twin on the pale panel low on the south wall by the way in; walk into the twin.
  let galleryOk = false;
  {
    group = "Route 1: up to the gallery";
    reset();
    put(...(ROOM.start.feet as [number, number, number]));
    const eye = state.feet.clone().add(v3(0, EYE, 0));
    const b = throwPortal(1, eye, v3(-6.2, 6.6, -C.hall.z));
    put(-4.2, C.walk, 7.8);
    const eye2 = state.feet.clone().add(v3(0, EYE, 0));
    const a = throwPortal(0, eye2, v3(-4.6, 2.0, C.hall.z));
    yield check("Route 1: portal on the north wall over the gallery, seen from the start", b.ok && Math.abs((b.pos?.[2] ?? 0) + C.hall.z) < 0.1, JSON.stringify(b));
    yield check("Route 1: its twin on the south wall by the way in", a.ok, JSON.stringify(a));
    const target = portals[0].pos.clone().setY(C.walk);
    run(4, () => ({ ahead: 1, yaw: facing(state.feet, target) }), () => Bd.passes > 0);
    settle();
    galleryOk = state.feet.y > C.gallery.top - 0.05 && state.feet.z < C.gallery.front;
    yield check("Route 1: you stand on the gallery", galleryOk, `at ${where()}`);
    Bd.passes = 0;
    yield check("Route 1: then along the gallery and out at the doorway", galleryOk && toDoor(), `at ${where()}`);
  }

  // ---- Route 4, wall to wall: from the walk by the way in, a portal low on the south wall, its twin on the north wall
  // over the gallery (over the parapet, west of the doorway); walk in, out on the gallery, along it to the door.
  {
    group = "Route 4: wall to wall";
    reset();
    put(-4.9, C.walk, 7.3);
    const eye = state.feet.clone().add(v3(0, EYE, 0));
    const a = throwPortal(0, eye, v3(-4.9, 2.0, C.hall.z));
    const b = throwPortal(1, eye, v3(-2.5, 6.6, -C.hall.z), portals[0].size);
    yield check("Route 4: a portal on the south wall, its twin on the north wall over the gallery", a.ok && b.ok, JSON.stringify([a, b]));
    const target = portals[0].pos.clone().setY(C.walk);
    run(6, () => ({ ahead: 1, yaw: facing(state.feet, target) }), () => Bd.passes > 0);
    settle();
    const up = state.feet.y > C.gallery.top - 0.05 && state.feet.z < C.gallery.front;
    yield check("Route 4: through the south wall, out on the gallery", up, `at ${where()}`);
    Bd.passes = 0;
    yield check("Route 4: then along the gallery and out at the doorway", up && toDoor(), `at ${where()}`);
  }

  // ---- Route 5, floor to ceiling: from the floor in the light, a portal on the roof over the gallery and one on the floor at
  // your feet; step onto it, drop through, fall out of the roof onto the gallery, and walk to the door.
  {
    group = "Route 5: floor to ceiling";
    reset();
    put(0, C.walk, -3.4);
    const eye = state.feet.clone().add(v3(0, EYE, 0));
    const b = throwPortal(1, eye, v3(-2.6, C.roof, -8.4));
    put(0, C.walk, -3.6);
    const eye2 = state.feet.clone().add(v3(0, EYE, 0));
    const a = throwPortal(0, eye2, v3(0, C.walk, -1.6));
    yield check("Route 5: a portal on the roof over the gallery, its twin on the floor", a.ok && b.ok, JSON.stringify([a, b]));
    const target = portals[0].pos.clone();
    run(6, () => ({ ahead: 1, yaw: facing(state.feet, target) }), () => Bd.passes > 0);
    run(3, () => ({}));
    settle();
    const up = state.feet.y > C.gallery.top - 0.05 && state.feet.z < C.gallery.front;
    yield check("Route 5: into the platform, out of the roof onto the gallery", up, `passes ${Bd.passes}, at ${where()}`);
    Bd.passes = 0;
    yield check("Route 5: then along the gallery and out at the doorway", up && toDoor(), `at ${where()}`);
  }

  // ---- Route 2, to the east ledge, a fling: up on the gallery (route 1), jump onto its parapet at the west end; from
  // there a portal on the west walk below, its twin on the walk under the hanging rope; step off the parapet, fall into
  // the first and come up out of the second fast enough to rise past the lintel, onto the ledge.
  {
    group = "Route 2: the fling to the east ledge";
    reset();
    put(-2.6, C.parapet + 0.1, -7.18);
    const onParapet = state.feet.y > C.parapet - 0.05;
    const eye = state.feet.clone().add(v3(0, EYE, 0));
    const a = throwPortal(0, eye, v3(-2.6, C.walk, -5.9));
    // The twin made small (two presses of the down arrow), to fit between the pool and the lintel above.
    const b = throwPortal(1, eye, v3(5.9, C.walk, 5.6), 0.8);
    yield check("Route 2: standing on the gallery's parapet", onParapet, where().join(","));
    yield check("Route 2: floor portal on the west walk below, thrown from the parapet", a.ok, JSON.stringify(a));
    yield check("Route 2: its twin on the walk under the rope, thrown from the parapet", b.ok, JSON.stringify(b));
    const target = portals[0].pos.clone();
    let frame = 0;
    run(4, () => {
      if (Bd.passes > 0 && frame++ % 6 === 0 && TRACE) log("   " + where().join(",") + " " + state.vel.toArray().map((v) => v.toFixed(1)).join(","));
      // Step off the parapet; out of the walk, lean east toward the ledge.
      if (Bd.passes > 0) return state.vel.y < 3 && state.feet.x < 7.3 ? { ahead: 1, yaw: -Math.PI / 2 } : {};
      return { ahead: state.feet.y > C.parapet - 0.1 ? 0.5 : 0, yaw: facing(state.feet, target) };
    });
    settle();
    const ok = state.feet.y > C.ledge - 0.05 && state.feet.x > 7.1;
    yield check("Route 2: you come up out of the walk and land on the east ledge", ok, `passes ${Bd.passes}, at ${where()}`);
    Bd.passes = 0;
  }

  // ---- Route 3, to the shrine: from the east walk, the pale panel behind the shrine's balcony shows across the pool,
  // between the west piers and over the balcony's parapet; a portal there, its twin on the panel by the way in; walk in.
  {
    group = "Route 3: to the shrine";
    reset();
    put(7.4, C.walk, 4.8);
    const eye = state.feet.clone().add(v3(0, EYE, 0));
    const b = throwPortal(1, eye, v3(-C.hall.x, 7.75, 4.8));
    // Its twin, still in hand, came down to the same size; thrown low on the panel by the way in.
    put(-4.2, C.walk, 7.8);
    const eye2 = state.feet.clone().add(v3(0, EYE, 0));
    const a = throwPortal(0, eye2, v3(-5.4, 0.9, C.hall.z), portals[1].size);
    yield check("Route 3: portal on the wall behind the shrine, seen across the hall", b.ok, JSON.stringify(b));
    yield check("Route 3: its twin on the south wall by the way in", a.ok, JSON.stringify(a));
    const target = portals[0].pos.clone().setY(C.walk);
    run(4, () => ({ ahead: 1, yaw: facing(state.feet, target) }), () => Bd.passes > 0);
    if (TRACE) log("   out at " + where().join(",") + " " + state.vel.toArray().map((v) => v.toFixed(1)).join(","));
    for (let k = 0; k < 6 && TRACE; k++) {
      run(0.1, () => ({}));
      log("   " + where().join(",") + " " + state.vel.toArray().map((v) => v.toFixed(1)).join(",") + " " + Bd.passes);
    }
    settle();
    const ok = state.feet.y > C.shrine.top - 0.05 && state.feet.x < C.shrine.x[1];
    yield check("Route 3: you stand in the shrine", ok, `at ${where()}`);
    Bd.passes = 0;
  }

  // ---- The tutorial, right after the power (it goes as you near it, about 3.5 m short of where it lay): throw straight
  // ahead (north, under the gallery, between its piers, at the wall) and turn and throw behind (at the pale wall beside the
  // door you came in by); then walk into the second and out of the first.
  {
    group = "The tutorial";
    reset();
    put(C.lure[0], C.walk, C.lure[2] + 3.4);
    const eye = state.feet.clone().add(v3(0, EYE, 0));
    const a = throwPortal(0, eye, v3(eye.x, eye.y, -20));
    // (The twin, called up after the first landed, comes at its size: index.tsx.)
    const b = throwPortal(1, eye, v3(-4.4, eye.y, C.hall.z), portals[0].size);
    yield check("Tutorial: the first throw, straight ahead, takes (the wall under the gallery)", a.ok, JSON.stringify(a));
    yield check("Tutorial: the second, behind, takes (the south wall by the door)", b.ok, JSON.stringify(b));
    const target = portals[1].pos.clone().setY(C.walk);
    if (TRACE) log("   passes before " + Bd.passes + " " + where());
    run(12, () => ({ ahead: 1, yaw: facing(state.feet, target) }), () => Bd.passes > 0);
    const out = where();
    settle();
    yield check("Tutorial: step through, walking to it", Bd.passes === 1, `passes ${Bd.passes}, came out at ${out}, now ${where()}`);
    Bd.passes = 0;
  }

  // ---- Playtest 2: a portal on the entry's shut slab (it passes for wall) works as one on the wall: from in front of it,
  // one on the slab and one under the gallery; walk into the slab's and come out under the gallery.
  {
    group = "The entry's slab";
    reset();
    put(0, C.walk, 6.8);
    const eye = state.feet.clone().add(v3(0, EYE, 0));
    const a = throwPortal(0, eye, v3(0, 1.6, C.hall.z));
    const b = throwPortal(1, eye, v3(-2.6, 2.0, -C.hall.z), portals[0].size);
    yield check("Entry slab: a portal on it and its twin under the gallery", a.ok && a.box === ROOM.boxes.findIndex((x) => x.tag === "entryDoor") && b.ok, JSON.stringify([a, b]));
    const target = portals[0].pos.clone().setY(C.walk);
    run(5, () => ({ ahead: 1, yaw: facing(state.feet, target) }), () => Bd.passes > 0);
    settle();
    yield check("Entry slab: walk into it, out under the gallery", Bd.passes === 1 && state.feet.z < -6, `passes ${Bd.passes}, at ${where()}`);
    Bd.passes = 0;
  }

  // ---- The power's portal: full size (1.6), flat on the floor where CISTERN.lure is, as index.tsx lays it (along x).
  {
    group = "The lure";
    reset();
    const [lx, ly, lz] = C.lure;
    const hit = raycast(v3(lx - 0.2, ly + 0.8, lz), v3(0, -1, 0));
    const spot = hit ? landing(hit, v3(1, 0, 0), 1.6, []) : null;
    if (tracing) {
      tr.marks = [[lx, ly, lz]];
      if (spot) tr.throws.push({ index: 0, from: [lx - 0.2, ly + 0.8, lz], at: [lx, ly, lz], ok: true, pos: arr(spot.pos), normal: [0, 1, 0], size: spot.size, box: spot.box });
    }
    yield check("The power's portal lies flat at full size on clear floor at CISTERN.lure", !!spot && spot.size > 1.59 && Math.abs(spot.pos.y - ly) < 0.05 && Math.hypot(spot.pos.x - lx, spot.pos.z - lz) < 0.3, JSON.stringify(spot && { pos: spot.pos.toArray().map((q) => +q.toFixed(2)), size: spot.size }));
  }

  // ---- The side chamber (round 3): on foot from the hall through the arch, down into the pool, up onto the island by the
  // altar; its walls and water take no portal; its pool is the only water.
  {
    group = "The side chamber";
    reset();
    const S = C.side;
    put(C.hall.x - 1.6, C.walk, -0.5);
    const toArch = v3(S.pool.x[0] - 0.6, 0, -0.5);
    run(6, () => ({ ahead: 1, yaw: facing(state.feet, toArch) }), () => state.feet.x > toArch.x - 0.2);
    settle();
    yield check("Side chamber: walk in from the hall through the arch", state.feet.x > S.arch.x[1] && Math.abs(state.feet.y - C.walk) < 0.05, `at ${where()}`);
    const altarSide = v3(S.island[0] + 0.3, 0, S.centre[1]);
    run(8, () => ({ ahead: 1, yaw: facing(state.feet, altarSide) }), () => state.feet.x > altarSide.x - 0.1 && state.feet.y > C.walk - 0.05);
    settle();
    yield check("Side chamber: down the step into the pool, up onto the island by the altar", state.feet.x > S.island[0] - 0.1 && Math.abs(state.feet.y - C.walk) < 0.05, `at ${where()}`);
    yield check("Side chamber: its pool is water (inPool), the hall's floor is not", inPool(S.pool.x[0] + 0.5, S.centre[1] + 1.5) && !inPool(0, -1.8) && !inPool(0, 6), "");
    put(S.pool.x[0] - 0.8, C.walk, S.centre[1] - 2.2);
    const eye = state.feet.clone().add(v3(0, EYE, 0));
    const wall = throwPortal(0, eye, v3(S.centre[0] + S.inradius, 2.2, S.centre[1] - 3.4));
    const water = throwPortal(0, eye, v3(S.pool.x[0] + 1.0, 0, S.centre[1] - 1.6));
    yield check("Side chamber: its walls and its water refuse a portal", !wall.ok && !water.ok, JSON.stringify([wall, water]));
    reset();
  }

  // ---- The walls round both doorways, with the door loop's edgeless pair hung beyond them (as doorLoop.ts places
  // portals 2 and 3: 0.6 m out, facing in, sized to cover the opening): the pair never refuses a portal on a wall.
  {
    group = "Round the doorways";
    reset();
    [C.exit, C.entry].forEach((d, k) => {
      const p = portals[2 + k];
      const out = v3(d.normal[0], 0, d.normal[2]).normalize();
      p.pos.set(d.pos[0], d.pos[1] + d.height / 2, d.pos[2]).addScaledVector(out, 0.6);
      p.normal.copy(out).negate();
      p.size = p.sizeGoal = Math.sqrt(((d.width / 2 / HALF.x) ** 2 + (d.height / 2 / HALF.y) ** 2) / 0.55);
      p.quat.setFromUnitVectors(v3(0, 0, 1), p.normal);
      p.right.set(0, 1, 0).cross(p.normal).normalize();
      p.scale = 1;
      p.seamless = true;
      p.state = "locked";
    });
    // Standing in the top doorway's mouth at a slow frame rate (the game clamps a frame to 1/20 s): the floor holds.
    {
      put(C.exit.pos[0], C.exit.pos[1], C.exit.pos[2] - 0.15);
      for (let t = 0; t < 1.5; t += 1 / 20) step(1 / 20, 0, 0, false);
      const y = state.feet.y;
      yield check("Top doorway: its floor holds you at 20 fps (beside the door pair)", Math.abs(y - C.exit.pos[1]) < 0.01, JSON.stringify(where()));
    }
    const g = C.gallery.top;
    for (const [name, feet, at] of [
      ["north wall west of the door", [4.2, g, -9.4], [5.2, 6.0, -C.hall.z]],
      ["north wall east of the door", [10.2, g, -9.4], [10.4, 6.0, -C.hall.z]],
      ["north wall over the door", [6.4, g, -9.0], [7.8, 9.2, -C.hall.z]],
      ["south wall beside the entry", [-5.6, C.walk, 7.0], [-5.6, 2.5, C.hall.z]],
      ["south wall over the entry", [0, C.walk, 6.0], [0, 6.5, C.hall.z]]
    ] as [string, number[], number[]][]) {
      const eye = v3(feet[0], feet[1] + EYE, feet[2]);
      const r = throwPortal(0, eye, v3(at[0], at[1], at[2]));
      yield check(`With the door loop's pair in place: ${name} takes a portal`, r.ok, JSON.stringify(r));
      portals[0].state = "off";
    }
    for (const k of [2, 3]) {
      portals[k].state = "off";
      portals[k].seamless = false;
    }
    reset();
  }
  return results;
}

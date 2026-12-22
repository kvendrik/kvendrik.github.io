// The player's body and how it moves: one place for the numbers, so the game (index.tsx), the route checks
// (src/levels/simBody.ts, routeSim.ts) and the Levels page's solver (src/levels/solver.ts) all move by the same ones.
// Changing one changes the game, the checks and the solver together (and the Gym level's checks say what it broke).
// No React and no renderer here.

// The eye over the feet, the body's half width (it is a box, 2 × RADIUS square) and its height (m).
export const EYE = 1.62;
export const RADIUS = 0.3;
export const HEIGHT = 1.75;
// Walking and running speed (m/s); gravity (m/s²) and a jump's speed up (m/s); the highest thing walked up onto
// without a jump (m).
export const WALK = 4.2;
export const RUN = 7;
export const GRAVITY = 13.5;
export const JUMP = 6.6;
export const STEP = 0.36;
// A new portal's size: big enough to walk through without ducking.
export const START_SIZE = 1.6;

// Coming out of a wall portal, the body is put on what it comes out in front of rather than in it (and under a roof
// rather than in it). Its middle comes out at the opening (index.tsx), so out of a small portal low on a wall (its
// middle less than half a body over the floor) the feet came out under the floor's top; out of one high on a wall the
// head came out in the roof; and out of one with a ledge across its lower part the legs came out in the ledge. The
// opening lets the body through what stands at its mouth, so it went on into that floor, roof or ledge, and once out of
// the opening's reach it was put out of it along whichever axis it moved on, metres in one frame (through the wall
// behind, back through the portal, or up onto a pilaster's top): the solver's "possible movement glitch" at the
// cistern's pilasters. What counts: a box wholly under the opening (its top no higher than the opening's foot) or wholly
// over it, or one that reaches out past the opening's reach (`MOUTH`: the body would still be in it as the opening stops
// letting it in) under the opening's middle or over it. A sill, a skirting or a pilaster's base at its mouth is passed as
// before, and walking out at a portal's foot already leaves the feet on its floor. `at`, `n`, `half`: the portal's
// middle, its normal and its half height. Returns the feet's new height.
type At = { x: number; y: number; z: number };
const MOUTH = 0.9 - RADIUS; // (index.tsx, passing(): the opening lets the body's middle in to 0.9 m out from its face)
export function clearAtExit(feet: At, height: number, at: At, n: At, half: number, boxes: ArrayLike<{ min: At; max: At }>) {
  let down = feet.y, up = feet.y;
  const foot = at.y - half, top = at.y + half;
  const face = at.x * n.x + at.y * n.y + at.z * n.z;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b.max.y <= feet.y || b.min.y >= feet.y + height) continue;
    if (feet.x + RADIUS <= b.min.x || feet.x - RADIUS >= b.max.x || feet.z + RADIUS <= b.min.z || feet.z - RADIUS >= b.max.z) continue;
    const out = Math.max(b.min.x * n.x, b.max.x * n.x) + Math.max(b.min.y * n.y, b.max.y * n.y) + Math.max(b.min.z * n.z, b.max.z * n.z) - face >= MOUTH;
    if (b.max.y <= (out ? at.y : foot + 0.02)) up = Math.max(up, b.max.y + 1e-4);
    else if (b.min.y >= (out ? at.y : top - 0.02)) down = Math.min(down, b.min.y - height - 1e-4);
  }
  // (a floor under it wins: where the two leave no room for the body, it stands)
  return up > feet.y ? up : down;
}

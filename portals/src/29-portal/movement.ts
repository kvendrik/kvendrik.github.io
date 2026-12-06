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

import { clamp, maxIndex } from './clock.js';

// A thumb often moves sideways a few pixels before a vertical drag. Allow
// the direction to settle until the first notch, then keep it for the drag.
export function scrubPosition(g, x, y, now, gap, running) {
  if (!g.axis) {
    g.origin ??= {x:g.x, y:g.y, at:g.at};
    if (!beginScrub(g,x,y,running)) return null;
  } else if (!g.locked) {
    const dx = Math.abs(x-g.origin.x), dy = Math.abs(y-g.origin.y);
    if (g.axis === 'x' ? dy > dx*1.35 : dx > dy*1.35) {
      // Rebase on pointer-down so neither the old velocity nor its tap
      // tolerance is applied to the new direction.
      const next = {...g.origin, touch:g.touch};
      if (beginScrub(next,x,y,running)) Object.assign(g,next,{velocity:0});
    }
  }
  const value = moveScrub(g, g.axis === 'x' ? x : y, now, gap);
  if (Math.round(value) !== Math.round(g.base)) g.locked = true;
  return value;
}

// Start at the edge of the tap tolerance. Counting that distance as a drag
// would make the first frame jump, particularly while the timer is running.
export function beginScrub(gesture, x, y, running) {
  const dx = x-gesture.x, dy = y-gesture.y;
  const distance = Math.hypot(dx,dy);
  const threshold = running ? 16 : gesture.touch ? 3 : 2;
  if (distance < threshold) return false;
  const axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
  gesture.axis = axis;
  gesture.lastPoint = gesture[axis];
  gesture[axis] += (axis === 'x' ? dx : dy) * threshold / distance;
  return true;
}

// Measure velocity from finger coordinates. The scale's origin can move
// when the finger pulls beyond a limit, even if the finger stops there.
export function moveScrub(gesture, point, now, gap) {
  const axis = gesture.axis;
  const previous = gesture.lastPoint ?? gesture[axis];
  if (previous !== point) {
    const ms = now - (gesture.at ?? now);
    const v = (previous - point) / Math.max(8, ms);
    // A reversal should never launch a flick in the old direction.
    const carry = gesture.velocity * v > 0 ? gesture.velocity : 0;
    gesture.velocity = ms < 1 || ms > 70 ? 0 : carry*.35 + v*.65;
    gesture.lastPoint = point;
    gesture.at = now;
  }
  const raw = gesture.base - (point - gesture[axis]) / gap;
  const bounded = clamp(raw, -1, maxIndex + 1);
  // Limit rubber-banding and respond immediately to a change in direction.
  gesture[axis] += (bounded - raw) * gap;
  return bounded;
}

export function coastTarget(from, velocity = 0, gap) {
  if (from <= 0 || from >= maxIndex) return clamp(from, 0, maxIndex);
  // Keep precision drags on the nearest notch. Blend in the 100 ms
  // projection gradually, so crossing one speed never adds a whole flick.
  const t = clamp((Math.abs(velocity) - .2) / .65, 0, 1);
  const travel = velocity * 100 / gap * t*t*(3-2*t);
  return clamp(Math.round(from + travel),
    Math.max(0, Math.ceil(from-30)), Math.min(maxIndex, Math.floor(from+30)));
}

export function releaseMotion(from, velocity = 0, gap) {
  const target = coastTarget(from, velocity, gap);
  const distance = target - from;
  const flick = target !== clamp(Math.round(from), 0, maxIndex);
  // Shorten the glide near the ends so it can start at the actual finger
  // velocity and still land exactly on the tick. A held drag eases in.
  const duration = distance === 0 ? 0 : flick ? Math.min(300, 3*distance*gap/velocity) : 135;
  const slope = distance ? clamp(velocity*duration/(gap*distance), 0, 3) : 0;
  function at(elapsedMs) {
    if (elapsedMs <= 0) return from;
    if (elapsedMs >= duration) return target;
    const t = elapsedMs / duration;
    // Slopes in [0,3] keep this curve monotone. Velocity and acceleration
    // are both zero where the finger-driven preview hands back to the timer.
    return target - distance*(1-t)**3*(1 + (3-slope)*t);
  }
  return { target, duration, at };
}

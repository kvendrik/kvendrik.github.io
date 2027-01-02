import { clockText } from './clock.js';

const ns = 'http://www.w3.org/2000/svg';
function shape(tag, attrs) {
  const el = document.createElementNS(ns, tag);
  for (const [k,v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}
// The overtime sign and extra minute space ease in independently.
function motion(value) {
  let from = value, to = value, start, ms;
  return {
    value,
    get target() { return to },
    get moving() { return this.value !== to },
    sample(now) {
      if (!this.moving || now <= start) return;
      const t = (now - start) / ms;
      if (t >= 1) return this.finish();
      this.value = from + (to - from) * Math.sin(t * Math.PI / 2) ** 2;
    },
    go(target, now, duration) {
      from = this.value;
      to = target;
      if (!duration || from === to) return this.finish();
      start = now;
      ms = duration;
    },
    finish() { this.value = to }
  };
}

const tickMs = 180, scrubMs = 88;
const dragTravel = 10;
// Instrument Serif has proportional figures and no tabular variant.
// Keep a fixed centre per figure to avoid horizontal shifts.
const pitch = 62;
const placeX = place => place < 2 ? 210 + (1-place)*pitch : 118 - (place-2)*pitch;
const numerals = text => text.replace(/\D/g,'').split('').reverse();
// Adapted from Lorenzo Cabra's Bencho Rolling Counter (see bencho-LICENSE.txt).
// Its default bounce of 45 gives these coefficients per 60 Hz frame.
const stiffness = .152, decay = .71, stagger = 45;
const frameMs = 1000 / 60;
const cell = 120;

// A clock changes by one visual stop per column. For example, at 10:00
// the tens of seconds goes straight back to 5 and the units back to 9.
// Two adjacent glyphs are enough, even on a wrap or a half-minute step.
function column(parent, place) {
  const slot = shape('g', {transform:'translate(' + placeX(place) + ' 0)'});
  const rows = [0,1].map(step => {
    const glyph = shape('text', {opacity:0, x:0, y:103, 'font-size':138});
    slot.append(glyph);
    return {glyph, digit:'', step};
  });
  parent.append(slot);
  let current = rows[0], position = 0, speed = 0, last = 0, pending;
  let drag;
  function label(row, digit) {
    if (row.digit === digit) return;
    row.glyph.textContent = row.digit = digit;
  }
  function paint() {
    // Scale Bencho's velocity blur to the larger type. At rest there is
    // no filter, including on the neighbouring stationary columns.
    const blur = Math.min(3, Math.abs(speed) * 2.4);
    slot.setAttribute('filter', blur > .15 ? 'blur(' + (blur*cell/46).toFixed(2) + 'px)' : 'none');
    for (const {glyph, digit, step} of rows) {
      let y = (step - position) * cell;
      if (drag && drag.low[place] !== drag.high[place]) {
        if (digit === drag.low[place]) y -= drag.fraction * dragTravel;
        if (digit === drag.high[place]) y += (1-drag.fraction) * dragTravel;
      }
      const fade = Math.max(0, Math.min(1, (Math.abs(y)/cell - .19) / .64));
      glyph.setAttribute('opacity',digit ? 1 - fade*fade*(3-2*fade) : 0);
      glyph.setAttribute('transform','translate(0 ' + y + ')');
    }
  }
  function land() {
    position = current.step;
    speed = 0;
  }
  function settle() {
    if (pending) label(current,pending.digit);
    pending = null;
    land();
    drag = null;
    paint();
  }
  function advance(now) {
    if (now <= last) return;
    let frames = (now-last) / frameMs;
    last = now;
    if (frames > 45) return land();
    // Subdivide dropped frames so the spring can't jump past its stop.
    while (frames > 0 && (position !== current.step || speed)) {
      const dt = Math.min(1,frames);
      speed = (speed + (current.step-position)*stiffness*dt) * decay**dt;
      position += speed*dt;
      frames -= dt;
      if (Math.abs(position-current.step) < .004 && Math.abs(speed) < .004) land();
    }
  }
  function sample(now) {
    if (pending && now >= pending.at) {
      advance(pending.at);
      const {digit, direction} = pending;
      pending = null;
      // Reverse an in-flight step without restarting. On a longer flick,
      // recycle only the more distant row and keep the spring's velocity.
      const other = rows[0] === current ? rows[1] : rows[0];
      const keep = Math.abs(other.step-position) < Math.abs(current.step-position) ? other : current;
      if (other.digit === digit && (other === keep || other.step === current.step + direction)) {
        current = other;
      } else {
        current = keep === other ? current : other;
        current.step = keep.step + direction;
        label(current,digit);
      }
    }
    advance(now);
    paint();
  }
  return {
    get moving() { return !!pending || position !== current.step || speed !== 0 },
    sample, settle,
    change(digit, direction, now, delay, instant) {
      if (instant) {
        pending = null;
        label(current,digit);
        settle();
      } else if (digit === current.digit) {
        pending = null;
      } else if (digit !== pending?.digit) {
        if (!this.moving) last = now;
        // Never queue a backlog of old values behind a fast drag.
        pending = {digit, direction, at: Math.min(now+delay,pending?.at ?? Infinity)};
      }
    },
    follow(next) {
      if (drag || next) {
        drag = next;
        paint();
      }
    }
  };
}

export function makeReadout(container, reduce) {
  const face = shape('g', {});
  for (const cy of [31,76]) face.append(shape('circle', {cx:164, cy, r:5.7, opacity:.8}));
  const plus = shape('text', {x:0, y:82, 'font-size':78, opacity:0});
  plus.textContent = '+';
  face.append(plus);
  container.append(face);
  const slots = [], extra = motion(0), sign = motion(0);
  let previous = '', seconds = 0, frame = 0, partial = false;
  function ensureColumns(n) {
    while (slots.length < n) slots.push(column(face,slots.length));
  }

  // Make room for a third minute digit gradually. The overtime sign
  // hangs to the left, so the four numerals stay centered at the gong.
  function layout() {
    const inset = extra.value*pitch;
    face.setAttribute('transform','translate(' + inset/2 + ' 0)');
    plus.setAttribute('transform','translate(' + (1-inset) + ' 0)');
    plus.setAttribute('opacity',sign.value*.85);
  }
  function tick(now) {
    frame = 0;
    let active = false;
    for (const slot of slots) {
      if (!slot.moving) continue;
      slot.sample(now);
      active ||= slot.moving;
    }
    if (sign.moving || extra.moving) {
      sign.sample(now);
      extra.sample(now);
      layout();
      active ||= sign.moving || extra.moving;
    }
    if (active) frame = requestAnimationFrame(tick);
  }
  function settle() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    for (const slot of slots) slot.settle();
    if (partial) extra.go(numerals(previous).length - 4,0,0);
    partial = false;
    sign.finish();
    extra.finish();
    layout();
  }
  reduce.addEventListener('change', settle);
  document.addEventListener('visibilitychange', settle);

  function seek(lower, upper, fraction) {
    const seconds = fraction < .5 ? lower : upper;
    const between = fraction > 0 && fraction < 1 && !reduce.matches && !document.hidden;
    const drag = between ? {
      low: numerals(clockText(lower)), high: numerals(clockText(upper)), fraction
    } : null;
    draw(clockText(seconds), seconds, {scrub:true, drag});
  }
  function draw(text, sec, {scrub = false, snap = false, drag = null} = {}) {
    const instant = !previous || snap || reduce.matches || document.hidden;
    if (text === previous && !partial && !drag) {
      if (instant && frame) settle();
      return;
    }
    const now = performance.now();
    const ms = instant ? 0 : scrub ? scrubMs : tickMs;
    const digits = numerals(text);
    ensureColumns(drag ? Math.max(drag.low.length,drag.high.length) : digits.length);
    const old = numerals(previous);
    const direction = sec < seconds ? -1 : 1;
    let delay = 0;
    slots.forEach((slot,i) => {
      if (old[i] !== digits[i]) {
        slot.change(digits[i] || '',direction,now,delay,instant);
        delay += stagger;
      }
      if (drag || partial) slot.follow(drag);
    });
    seconds = sec;
    if (text.startsWith('+') !== previous.startsWith('+')) {
      sign.go(text.startsWith('+') ? 1 : 0, now, ms);
    }
    if (drag || partial) {
      const width = drag ? drag.low.length + (drag.high.length-drag.low.length)*drag.fraction : digits.length;
      extra.go(width - 4,now,0);
      layout();
    } else if (extra.target !== digits.length - 4) {
      extra.go(digits.length - 4,now,ms);
    }
    partial = !!drag;
    previous = text;
    if (instant) settle();
    else if (!frame && (sign.moving || extra.moving || slots.some(slot => slot.moving))) {
      frame = requestAnimationFrame(tick);
    }
  }
  draw.seek = seek;
  return draw;
}

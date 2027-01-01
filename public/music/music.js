import releases from './records.js?v=25';

const $ = id => document.getElementById(id);
const stage = $('stage'), shelf = $('shelf'), sheet = $('sheet');
const surface = document.querySelector('main'), details = $('details');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const desktop = matchMedia('(min-width: 701px) and (hover: hover) and (pointer: fine)');
surface.classList.toggle('desktop', desktop.matches);
const count = releases.length;
const wrap = n => ((n % count) + count) % count;
const distance = n => wrap(n + count / 2) - count / 2;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const art = r => '/vinyl/' + r.id + '/cover.webp';
const initial = () => Math.max(0, releases.findIndex(r => r.id === location.hash.slice(1)));
const opening = initial();
let position = opening, goal = position, selected = position;
// The static shelf needs no cover backdrops, even while scrubbing.
const query = new URLSearchParams(location.search);
const shelfView = query.get('view') === 'shelf';
if (shelfView) surface.classList.add('shelf-view');
const background = query.get('bg') || 'oil';
let artLayer;
const wash = background === 'cover' ? $('wash') : null;
if (wash) document.body.classList.add('cover-mode');
function makeBackdrop(r, i) {
  const bg = new Image();
  if (i === selected) {
    bg.fetchPriority = 'high';
    bg.classList.add('current');
  }
  // Keep the full-size blur out of the compositor during a swipe. New
  // releases still work with just a cover while their wash is being prepared.
  bg.onerror = () => {
    bg.onerror = null;
    bg.classList.add('original');
    bg.src = art(r);
  };
  bg.src = 'wash/' + r.id + '.webp';
  bg.alt = '';
  wash.append(bg);
  return bg;
}
const nodes = releases.map((r, i) => {
  const bg = wash ? makeBackdrop(r, i) : null;
  const album = document.createElement('button');
  album.type = 'button';
  album.tabIndex = -1;
  album.className = 'record';
  album.dataset.index = i;
  album.setAttribute('aria-label', 'Select ' + r.title + ' by ' + r.artist);
  if (desktop.matches && i !== selected) album.setAttribute('aria-hidden','true');
  album.innerHTML = '<span class="disc"><img draggable="false" alt="" src="/vinyl/' + r.id + '/disc.webp?v=23"></span>' +
    '<span class="sleeve"><img draggable="false" alt="" src="' + art(r) + '"></span>';
  const away = Math.abs(distance(i - selected));
  for (const image of album.querySelectorAll('img')) {
    image.fetchPriority = !away ? 'high' : away === 1 ? 'auto' : 'low';
    if (away > 1) image.decoding = 'async';
  }
  shelf.append(album);
  return {
    album, bg,
    sleeve: album.querySelector('.sleeve'),
    disc: album.querySelector('.disc'),
    print: album.querySelector('.disc img')
  };
});

let step, spacing, depth, width, stageWidth;
let frame = 0, drag = null, wheelEnd, wheelActive = false;
let intro = reduce.matches ? 1 : 0;
let pullOut = 1, pullFrame = 0, focusRecord = false;
const title = r => r.title + ' — ' + r.artist;
// Keep names like Wu-Tang together in previews and dialog titles.
const keepHyphens = text => text.replace(/(\w)-(?=\w)/g, '$1\u2011');

// The backdrop follows a committed selection, never the transient shelf position.
// Freeze an unfinished dissolve if another gesture starts, then continue from
// the visible blend when the new record is seated.
const backgroundWeights = () => nodes.map(({bg}) => Number(getComputedStyle(bg).opacity));
function backdrop(index) {
  artLayer?.select(releases[index]);
  if (!wash) return;
  const next = nodes[index].bg;
  if (next.classList.contains('current') && !next.style.opacity) return;
  if (!next.complete) {
    next.onload = () => {
      if (selected === index && !details.inert) backdrop(index);
    };
    return;
  }
  if (!next.naturalWidth) return;
  const weights = backgroundWeights();
  for (const fade of wash.getAnimations({subtree:true})) fade.cancel();
  nodes.forEach(({bg}, i) => {
    const target = Number(i === index);
    bg.style.removeProperty('opacity');
    bg.classList.toggle('current', i === index);
    if (weights[i] !== target) {
      bg.animate({opacity:[weights[i],target]}, {
        duration: reduce.matches ? 125 : 280,
        easing:'ease'
      });
    }
  });
}
// A gesture owns the whole composition. Pin both the colour mix and the
// current pose when a finger interrupts the return to rest.
const actions = details.querySelector('.actions');
let visibility = 1, travel = 0, poseFrame = 0, departure;
function compose(amount, offset) {
  visibility = amount;
  travel = offset;
  const lift = reduce.matches ? 0 : 1 - amount;
  details.style.visibility = amount === 0 ? 'hidden' : 'visible';
  details.style.opacity = amount;
  details.style.transform = lift ? 'translate3d(0,' + 8 * lift + 'px,0)' : '';
  // The controls recede first and settle just behind the title.
  actions.style.opacity = amount;
  actions.style.transform = lift ? 'translate3d(0,' + 5 * lift + 'px,0)' : '';

  if (!wash && !artLayer) return;
  // Keep the current backdrop inside its zoomed edges on long swipes.
  const pan = reduce.matches ? 0 : Math.tanh(offset * .75);
  if (artLayer) return artLayer.pan(pan);
  const depth = Math.abs(pan);
  wash.style.transform = pan ? 'translate3d(' + -2.8 * pan + '%,0,0) scale(' + (1 + .088 * depth) + ')' : '';
  wash.style.opacity = pan ? .63 - .13 * depth : '';
}
function scrubDetails() {
  const delta = position - departure.position;
  const t = Math.min(1, Math.abs(delta) / .21);
  const target = shelfView ? 0 : departure.visibility * (1 - t * t * (3 - 2 * t));
  // Follow slow gestures exactly. A coalesced flick can cross the entire
  // fade in one event, so limit how much the text can change in one frame.
  const now = performance.now();
  const elapsed = now - departure.time;
  const limit = (target === departure.target ? elapsed : Math.min(24, elapsed)) / 60;
  departure.target = target;
  departure.time = now;
  const amount = clamp(target, visibility - limit, visibility + limit);
  compose(amount, departure.travel + delta);
  cancelAnimationFrame(poseFrame);
  if (amount !== target) poseFrame = requestAnimationFrame(scrubDetails);
}
function restoreDetails(changed, instant) {
  cancelAnimationFrame(poseFrame);
  departure = null;
  details.inert = false;
  surface.classList.remove('moving');
  if (shelfView) unfold(true);
  if (instant) return compose(1, 0);
  const from = changed ? 0 : visibility, offset = travel;
  if (from === 1 && !offset) return;
  const start = performance.now(), duration = reduce.matches ? 125 : 280;
  function tick(now) {
    const t = clamp((now - start) / duration, 0, 1);
    const remaining = (1 - t) ** 3;
    compose(1 - (1 - from) * remaining, offset * remaining);
    if (t < 1) poseFrame = requestAnimationFrame(tick);
  }
  tick(start);
}
function hideDetails() {
  if (details.inert) return;
  if (details.contains(document.activeElement)) nodes[selected].album.focus({preventScroll:true});
  cancelAnimationFrame(poseFrame);
  departure = {position, visibility, travel, time: performance.now() - 12};
  artLayer?.hold();
  const fades = wash?.getAnimations({subtree:true}) ?? [];
  if (fades.length) {
    // Pausing a composited fade can apply a later frame in WebKit. Pin the
    // actual rendered mix before handing control back to the gesture.
    const weights = backgroundWeights();
    nodes.forEach(({bg}, i) => { bg.style.opacity = weights[i]; });
    for (const fade of fades) fade.cancel();
  }
  details.inert = true;
  surface.classList.add('moving');
  if (shelfView) unfold(false);
}
function previewRecord(button, direction, r) {
  button.setAttribute('aria-label', direction + ' record, ' + title(r));
  const preview = button.querySelector('.preview');
  preview.firstElementChild.textContent = keepHyphens(r.title);
  preview.lastElementChild.textContent = keepHyphens(r.artist);
}
function showDetails(index, instant = false) {
  const prior = nodes[selected].album;
  const album = nodes[index].album;
  const changed = prior !== album;
  const r = releases[index];
  const label = title(r) + ', ' + (index + 1) + ' of ' + count;
  backdrop(index);
  // Give the new button its final name and action before handing it focus.
  album.removeAttribute('aria-hidden');
  album.tabIndex = 0;
  album.setAttribute('aria-current','true');
  album.setAttribute('aria-haspopup','dialog');
  album.setAttribute('aria-label','View tracks for ' + label);
  if ((shelf.contains(document.activeElement) || focusRecord && document.activeElement === document.body) &&
      album !== document.activeElement) {
    album.focus({preventScroll:true});
  }
  focusRecord = false;
  if (!changed && album.classList.contains('open')) {
    if (details.inert) restoreDetails(false, instant);
    return;
  }
  if (changed) {
    prior.tabIndex = -1;
    prior.classList.remove('open');
    prior.removeAttribute('aria-current');
    prior.removeAttribute('aria-haspopup');
    prior.setAttribute('aria-label','Select ' + title(releases[selected]));
    if (desktop.matches) prior.setAttribute('aria-hidden','true');
    // The arrows retain focus while the visible details may still be inert.
    $('selection').textContent = document.activeElement === album ? '' : label;
  }
  selected = index;
  album.classList.add('open');
  $('album').textContent = r.title;
  $('byline').classList.toggle('long', r.artist.length > 21);
  $('byline').innerHTML = '<b>' + r.artist + '</b><span class="year"><span class="dot">·</span>' + r.year +
    '</span><span class="count"><span class="dot">·</span>' + r.sides.flat().length + ' tracks</span>';
  fitNames();
  $('listen').href = r.spotify;
  previewRecord($('previous'), 'Previous', releases[wrap(index-1)]);
  previewRecord($('next'), 'Next', releases[wrap(index+1)]);
  $('share').setAttribute('aria-label','Share ' + title(r));
  $('tracks').setAttribute('aria-label','Show ' + r.title + ' track list');
  restoreDetails(true, instant);
}

// Alternate layout. Sliding the row controls how far each jacket projects
// from the shelf. Only the settled jacket releases its disc.
function unfold(opening) {
  cancelAnimationFrame(pullFrame);
  const from = pullOut, to = opening ? 1 : 0;
  if (from === to) return;
  const start = performance.now(), duration = opening ? 385 : 150;
  function tick(now) {
    const t = reduce.matches ? 1 : clamp((now-start)/duration, 0, 1);
    const eased = 1 - (1 - t) ** 3;
    pullOut = from + (to - from) * eased;
    paintShelf();
    if (t < 1) pullFrame = requestAnimationFrame(tick);
  }
  tick(start);
}
// Look along a single shelf. The base, spines and jackets use one eye
// position above the records. The right end is closer to the viewer.
const yaw = 38;
const shelfYaw = yaw * Math.PI / 180;
const shelfCos = Math.cos(shelfYaw), shelfSin = Math.sin(shelfYaw);
let rowPitch, board;
function buildShelf() {
  board = document.createElement('div');
  board.className = 'ledge';
  board.setAttribute('aria-hidden','true');
  shelf.prepend(board);
  const luma = c => parseInt(c.slice(1,3),16)*.3 + parseInt(c.slice(3,5),16)*.59 + parseInt(c.slice(5,7),16)*.11;
  for (const [i,node] of nodes.entries()) {
    const r = releases[i];
    const spine = document.createElement('span');
    spine.className = 'spine';
    const binding = document.createElement('span');
    binding.className = 'binding';
    spine.append(binding);
    spine.setAttribute('aria-hidden','true');
    const ink = r.palette[1];
    const paper = r.palette[2];
    const base = i % 3 === 1 ? paper : ink;
    spine.style.setProperty('--binding',base);
    spine.style.color = luma(base)>134 ? '#171516' : '#fcf9f0';
    for (const string of [r.artist,r.title,r.year]) {
      const field = document.createElement('span');
      field.textContent = string;
      binding.append(field);
    }
    node.album.append(spine);
    node.spine = spine;
  }
}
function measureShelf() {
  const ratio = stageWidth / width;
  rowPitch = clamp(.055 * ratio,.142,.27);
  // Project the front and back edges into viewport coordinates. Keeping the
  // shelf finite avoids crossing the camera plane in wide landscape views.
  const edge = (y, depth) => [-.5,.5].map(side => {
    const x = stageWidth * side;
    const screenY = y * (camera*width + x*shelfSin/shelfCos) / (camera + depth/shelfCos);
    return (side < 0 ? '0% ' : '100% ') + (screenY + (1 - eyeHeight)*width) + 'px';
  });
  const [a,b] = edge(1.291,.85);
  const [c,d] = edge(1.291,0);
  const [e,f] = edge(1.346,0);
  board.style.setProperty('--top', 'polygon(' + [a,b,d,c].join(',') + ')');
  board.style.setProperty('--lip', 'polygon(' + [c,d,f,e].join(',') + ')');
}
// Project each vertical face around its leading edge. A common eye point
// keeps the spines and sleeve bottoms on the ledge throughout a scrub.
const camera = 5.24, eyeHeight = 1.07;
function face(x, y, z, angle, size, offset) {
  const scaleX = size * Math.cos(angle), depth = size * Math.sin(angle);
  const zoom = camera / (camera - z + offset * depth);
  const left = (x + offset * scaleX) * zoom;
  const top = y * zoom - eyeHeight;
  const perspective = depth * zoom / camera;
  return 'matrix3d(' + [scaleX*zoom, -eyeHeight*perspective, 0, perspective/width,
    0, size*zoom, 0, 0, 0, 0, 1, 0, (left + .5)*width, top*width, 0, 1].join(',') + ')';
}
function paintShelf() {
  const open = pullOut * intro;
  const extra = desktop.matches ? .05 : 0;
  // Leave more slots on the far end, where perspective packs them closer.
  const behind = Math.round(count * .61);
  for (const [i, {album, sleeve, disc, print, spine}] of nodes.entries()) {
    const d = wrap(i - position + behind) - behind;
    const amount = clamp(1 - Math.abs(d),0,1);
    const lift = amount*amount*(3 - 2*amount);
    const reveal = lift * open * (details.inert && i !== selected ? 0 : 1);
    const slot = rowPitch * d;
    const shift = clamp(d,0,1) * (.408 + open*(.375 + extra*1.6));
    const along = slot + shift + clamp(d,-1,0) * (.655 + open*(.392 + extra));
    const size = .77 + .23*lift;
    const closed = 1 - reveal;
    const x = (along*shelfCos - .404*lift)*closed;
    const y = .898 + .14*lift + .032*reveal;
    const z = (along*shelfSin + .40*lift)*closed;
    const turn = (90 - yaw - 17*lift)*closed * Math.PI / 180;
    const offset = -(.79 + extra)*reveal;
    const angleX = Math.cos(turn)*size, angleZ = Math.sin(turn)*size;
    const light = clamp(.67 + .008*d + .33*lift,.48,1);
    album.style.zIndex = String(30 + Math.floor(d) + (lift > .05 ? 30 : 0));
    const opacity = clamp(Math.min(d + behind,count - behind - d)*1.25,0,1);
    album.style.opacity = opacity;
    album.style.visibility = opacity ? 'visible' : 'hidden';
    sleeve.style.filter = 'brightness(' + light + ')';
    sleeve.style.transform = face(x,y,z,turn,size,offset);
    spine.style.transform = face(x + offset*angleX,y,z - offset*angleZ,turn - Math.PI/2,size,0);
    spine.style.opacity = (desktop.matches ? 1 : light) * (1-reveal);
    if (reveal > .002) {
      disc.style.transform = face(x,y,z,turn,size,(-.187 + extra)*reveal);
      print.style.transform = 'rotate(' + (-24 * (1 - reveal)) + 'deg)';
    }
    disc.style.visibility = reveal > .002 ? 'visible' : 'hidden';
    sleeve.style.setProperty('--shade', Math.min(1,reveal * 4));
  }
}

// Fractional distance is the single source of truth for both the shelf and the
// vinyl. Dragging, reversing, interrupting a snap and letting go use the same pose.
function paint() {
  if (departure) scrubDetails();
  if (shelfView) return paintShelf();
  const wide = desktop.matches;
  for (const [i, {album, sleeve, disc, print}] of nodes.entries()) {
    const d = distance(i - position);
    const t = Math.abs(d), turn = Math.min(t, 1);
    if (t > 2.78) {
      if (album.style.visibility !== 'hidden') album.style.visibility = 'hidden';
      continue;
    }
    const x = Math.sign(d) * (turn * spacing + Math.max(0, t - 1) * width * (wide ? .59 : .54));
    const angle = reduce.matches ? 0 : -Math.sign(d) * turn * 43;
    // Keep the side jackets opaque so the background doesn't tint the print.
    const opacity = wide ? clamp(1 - .04*turn - .59*Math.max(0,t-1),0,1)
                         : Math.max(0, 1 - .53 * turn - .265 * Math.max(0,t - 1));
    if (wide) sleeve.style.setProperty('--ink', 1 - .43*turn);
    album.style.transform = 'translate3d(' + x + 'px,0,0) perspective(' + depth + 'px) rotateY(' + angle + 'deg) scale(' + (1 - .235 * turn - .12 * Math.max(0,t-1)) + ')';
    album.style.zIndex = String(Math.round(100 - t * 30));
    album.style.opacity = opacity;
    album.style.visibility = 'visible';

    const reveal = (i === opening ? intro : 1) * (1 - turn) ** 2 * (1 + turn);
    // Keep the pair centered as the label clears the jacket.
    sleeve.style.transform = 'translate3d(' + ((wide ? -33.5 : -29) * reveal) + '%,0,0)';
    disc.style.transform = 'translate3d(' + ((wide ? 37.5 : 32.8) * reveal) + '%,0,0)';
    print.style.transform = 'rotate(' + (reduce.matches ? 0 : -21 * (1 - reveal)) + 'deg)';
    sleeve.style.setProperty('--shade', Math.min(1, reveal * 4));
  }
}
// Measure only at rest or on a resize, never during the drag.
function fitNames() {
  const available = $('names').clientWidth - 28;
  for (const field of [$('album'), $('byline')]) {
    const fit = Math.min(1, available / Math.max(1, field.offsetWidth));
    field.style.setProperty('--fit', fit);
  }
}
function resize() {
  fitNames();
  stageWidth = stage.clientWidth;
  width = nodes[0].album.offsetWidth;
  if (shelfView) measureShelf();
  depth = width * 2.55;
  spacing = desktop.matches ? clamp(stageWidth * .38, width * 1.195, width * 1.265)
                            : clamp(stageWidth * .438, width * 1.08, width * 1.23);
  step = shelfView ? clamp(width * .29, 66, 130) : Math.min(spacing * .5, stage.clientWidth * .27, 210);
  paint();
}
new ResizeObserver(resize).observe(stage);
desktop.addEventListener('change', () => {
  surface.classList.toggle('desktop', desktop.matches);
  // Touch layouts don't have arrow buttons, so expose adjacent covers there.
  nodes.forEach(({album}, i) => {
    if (desktop.matches && i !== selected) album.setAttribute('aria-hidden','true');
    else album.removeAttribute('aria-hidden');
  });
  resize();
});
function vibrateOnSnap() {
  try {
    navigator.vibrate?.(16);
  } catch { /* The host may disallow vibration. */ }
}
function cancel() {
  cancelAnimationFrame(frame);
  frame = 0;
  clearTimeout(wheelEnd);
  wheelActive = false;
}
// The target is a whole slot. Velocity shapes the approach without moving
// the mouse's release point to a different album.
function settle(target, {touch = false, speed = 0, instant = false} = {}) {
  cancel();
  goal = Math.round(target);
  const index = wrap(goal), from = position;
  const animate = !instant && !reduce.matches && Math.abs(from - goal) > .001;
  if (animate) hideDetails();
  const finish = () => {
    frame = 0;
    position = goal;
    if (instant) {
      cancelAnimationFrame(pullFrame);
      pullOut = intro = 1;
    }
    paint();
    position = goal = index;
    const changed = selected !== index;
    if (changed) intro = 1;
    showDetails(index, instant);
    if (touch && changed) vibrateOnSnap();
    const hash = '#' + releases[index].id;
    if (location.hash !== hash) history.replaceState(null, '', hash);
  };
  if (!animate) return finish();

  // A critically damped approach. Keep the first frames visible even if
  // a background tab or a slow texture decode delays the next paint.
  const length = Math.abs(goal - from);
  const duration = clamp(200 + 145 * Math.sqrt(length), 200, 540);
  const velocity = clamp(speed * duration / (step * (goal - from)), 0, 3.8);
  let elapsed = 0, last = performance.now();
  function tick(now) {
    elapsed += clamp(now - last, 0, 42);
    last = now;
    const t = Math.min(1, elapsed / duration);
    const residual = (1 - t) ** 4 * (1 + (4 - velocity) * t);
    if (t === 1 || (t > .55 && length * residual * spacing < .25)) return finish();
    position = goal + (from - goal) * residual;
    paint();
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
}
function choose(i, opts) {
  settle(position + distance(i-position), opts);
}
function advance(amount, opts) {
  settle((frame ? goal : Math.round(position)) + amount, opts);
}
for (const button of [$('previous'), $('next')]) {
  button.onclick = e => {
    if (!drag && !sheet.open) advance(button.id === 'next' ? 1 : -1, {instant:e.detail === 0});
  };
  button.onpointerleave = button.onblur = () => {
    if (!button.matches(':hover, :focus-visible')) button.classList.remove('quiet');
  };
}

// An edge swipe can become Back/Forward before the first move. Only claim
// single touches near the edges of the shelf, leaving controls and zoom alone.
const captureGesture = {capture:true, passive:false};
surface.addEventListener('touchstart', e => {
  if (!e.cancelable || e.touches.length !== 1 || sheet.open || e.target.closest('.actions, .browse')) return;
  if (window.visualViewport?.scale > 1) return;
  const x = e.touches[0].clientX;
  const edge = Math.min(44, innerWidth * .1);
  if (x <= edge || x >= innerWidth - edge) e.preventDefault();
}, captureGesture);
surface.addEventListener('touchmove', e => {
  if (e.touches.length === 1 && e.cancelable) e.preventDefault();
}, captureGesture);
surface.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0 || drag || sheet.open || e.target.closest('.actions, .browse')) return;
  cancel();
  if (e.pointerType === 'mouse') e.preventDefault();
  const button = e.target.closest('.record');
  drag = {
    id:e.pointerId, x:e.clientX, start:e.clientX, y:e.clientY, origin:position, time:e.timeStamp,
    button, velocity:0, moved:false,
    touch:e.pointerType === 'touch'
  };
  surface.setPointerCapture(e.pointerId);
});
function moveDrag(e) {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = drag.start - e.clientX;
  if (!drag.moved && Math.abs(dx) < 4) return;
  if (!drag.moved) {
    drag.moved = true;
    stage.classList.add('dragging');
    hideDetails();
  }
  const dt = e.timeStamp - drag.time;
  if (dt > 0) {
    const sample = (drag.x - e.clientX) / Math.max(8, dt);
    drag.velocity = dt > 80 || sample * drag.velocity < 0
      ? sample : .4 * drag.velocity + .6 * sample;
  }
  drag.x = e.clientX;
  drag.time = e.timeStamp;
  position = drag.origin + dx / step;
  paint();
}
surface.addEventListener('pointermove', moveDrag);
function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  // Mouseup can carry the last bit of distance after a coalesced move.
  if (e.type === 'pointerup' && drag.x !== e.clientX) moveDrag(e);
  const d = drag;
  drag = null;
  stage.classList.remove('dragging');
  if (surface.hasPointerCapture(d.id)) surface.releasePointerCapture(d.id);
  if (e.type !== 'pointerup') {
    // An OS touch cancellation can be the beginning of a pinch. A mouse
    // leaving the window should finish at the nearest visible cover.
    return d.touch ? choose(selected) : settle(position);
  }
  if (!d.moved) {
    if (!d.button || Math.abs(d.y - e.clientY) > 8) return settle(position);
    const choice = Number(d.button.dataset.index);
    if (choice === selected && !details.inert) return showTracks();
    return choose(choice, d);
  }
  const speed = e.timeStamp - d.time > 65 ? 0 : d.velocity;
  const flick = d.touch && !shelfView ? clamp(speed * 60 / step, -.36, .36) : 0;
  settle(position + flick, {touch:d.touch, speed});
}
for (const type of ['pointerup','pointercancel','lostpointercapture']) surface.addEventListener(type, endDrag);
addEventListener('blur', () => {
  if (drag && !drag.touch) endDrag({type:'blur', pointerId:drag.id});
});
stage.addEventListener('click', e => {
  if (e.detail !== 0 || drag) return;
  const choice = e.target.closest('[data-index]')?.dataset.index;
  if (choice === undefined) return;
  if (+choice === selected) showTracks();
  else choose(+choice);
});

addEventListener('wheel', e => {
  if (sheet.open || e.ctrlKey || e.metaKey) return;
  if (e.cancelable) e.preventDefault();
  if (drag) return;
  const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
  const delta = horizontal ? e.deltaX : e.deltaY;
  if (!delta) return;
  if (!wheelActive && (e.deltaMode !== 0 || (!horizontal && [100,120].includes(Math.abs(delta))))) {
    advance(Math.sign(delta));
    return;
  }
  if (!wheelActive) {
    cancel();
    hideDetails();
    wheelActive = true;
  }
  const wheelStep = desktop.matches ? Math.min(step, 180) : step;
  position += clamp(delta * (e.deltaMode ? 30 : 1) / wheelStep, -.87, .87);
  paint();
  clearTimeout(wheelEnd);
  wheelEnd = setTimeout(() => settle(position), 100);
}, captureGesture);

// Tab stays native. Only the current sleeve is in the tab order.
// Arrow keys navigate records. Keep focus on the album through a long jump.
addEventListener('keydown', e => {
  if (sheet.open || drag || e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
  if (e.key === 'Escape') {
    stage.querySelectorAll('.browse:is(:hover, :focus-visible)').forEach(button => button.classList.add('quiet'));
    return;
  }
  if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)) return;
  e.preventDefault();
  if (e.target.closest?.('#compare')) return;
  focusRecord = document.activeElement === document.body || shelf.contains(document.activeElement) || details.contains(document.activeElement);
  // A second key (including Enter) must act on the new record immediately.
  if (e.key === 'Home' || e.key === 'End') choose(e.key === 'Home' ? 0 : count - 1, {instant:true});
  else advance(e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1, {instant:true});
});
addEventListener('hashchange', () => {
  if (sheet.open) dismissSheet();
  if (drag) endDrag({type:'pointercancel',pointerId:drag.id});
  choose(initial());
});

const time = t => Math.floor(t/60) + ':' + String(t%60).padStart(2,'0');
function setSheetHeader(r, summary) {
  $('mini').src = art(r);
  $('sheetTitle').textContent = keepHyphens(r.title);
  $('summary').textContent = summary;
}
function showTracks() {
  if (sheet.open || details.inert || drag) return;
  const r = releases[selected], songs = $('songs');
  const duration = r.sides.flat().reduce((s,track) => s+track[1],0);
  setSheetHeader(r, r.artist + ' · ' + r.year + ' · ' + Math.round(duration/60) + ' min');
  songs.replaceChildren();
  r.sides.forEach((side,i) => {
    const header = document.createElement('h3');
    const letter = String.fromCharCode(65 + i);
    header.textContent = 'Side ' + letter;
    const list = document.createElement('ol');
    side.forEach(([name,duration,trackId],n) => {
      const row = document.createElement('li');
      const index = document.createElement('span'), runtime = document.createElement('span');
      index.textContent = letter + (n+1);
      runtime.textContent = time(duration);
      runtime.className = 'time';
      if (trackId) {
        const link = document.createElement('a');
        link.href = 'https://open.spotify.com/track/' + trackId;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', index.textContent + ' ' + name + ', ' + runtime.textContent + ' · Open in Spotify');
        link.title = 'Open in Spotify';
        link.innerHTML = '<svg aria-hidden="true"><use href="#spotify"/></svg>';
        link.prepend(index, name, runtime);
        row.append(link);
      } else {
        row.append(index, name, runtime);
      }
      list.append(row);
    });
    songs.append(header,list);
  });
  present('tracks');
  songs.scrollTop = 0;
}
let sharedRecord, copiedTimer;
$('share').onclick = () => {
  if (sheet.open || details.inert || drag) return;
  const r = releases[selected];
  const link = new URL('/music/', location.origin);
  if (shelfView) link.searchParams.set('view','shelf');
  link.hash = r.id;
  sharedRecord = {title:title(r) + ' · On Rotation', url:link.href};
  setSheetHeader(r, r.artist);
  $('sendLink').hidden = !navigator.share;
  $('permalink').hidden = true;
  $('permalink').value = link.href;
  $('copyLabel').textContent = 'Copy link';
  $('copyIcon').setAttribute('href','#copyGlyph');
  present('share');
};
$('sendLink').onclick = async () => {
  const data = sharedRecord;
  try {
    await navigator.share(data);
    if (sharedRecord === data) dismissSheet();
  } catch (error) {
    if (sharedRecord !== data || error.name === 'AbortError') return;
    $('sendLink').hidden = true;
    $('copyLink').focus({preventScroll:true});
  }
};
$('copyLink').onclick = async () => {
  const data = sharedRecord;
  if (!data || copiedTimer) return;
  try {
    await navigator.clipboard.writeText(data.url);
    if (sharedRecord !== data) return;
    $('copyLabel').textContent = 'Link copied';
    $('copyIcon').setAttribute('href','#checkGlyph');
    copiedTimer = setTimeout(dismissSheet, 900);
  } catch {
    if (sharedRecord !== data) return;
    const field = $('permalink');
    field.hidden = false;
    field.focus({preventScroll:true});
    field.select();
  }
};
$('brand').onclick = () => present('about');
function present(mode) {
  if (sheet.open || drag) return;
  sheet.dataset.mode = mode;
  sheet.setAttribute('aria-labelledby', mode === 'about' ? 'aboutTitle' : mode === 'share' ? 'shareTitle sheetTitle' : 'sheetTitle');
  $('dismiss').setAttribute('aria-label', mode === 'tracks' ? 'Close track list' : 'Close');
  $('songs').hidden = mode !== 'tracks';
  $('about').hidden = mode !== 'about';
  $('shareMenu').hidden = mode !== 'share';
  sheet.showModal();
  sheetMotion(false);
}

const dimmer = $('dimmer');
const handle = sheet.querySelector('.sheet-head');
const phone = matchMedia('(max-width:700px), (pointer:coarse) and (max-height:540px)');
let sheetAnimation, shadeAnimation, pull, closing = false;
const isDrawer = () => phone.matches || sheet.dataset.mode === 'share';

function stopSheetMotion() {
  // A queued finish from the entrance must never cancel a newer exit.
  if (sheetAnimation) sheetAnimation.onfinish = null;
  sheetAnimation?.cancel();
  shadeAnimation?.cancel();
}
function sheetMotion(exit, returning = false) {
  closing = exit;
  if (exit) {
    sharedRecord = null;
    clearTimeout(copiedTimer);
    copiedTimer = 0;
    pull = null;
  }
  const slide = isDrawer() && !reduce.matches;
  const closed = reduce.matches ? {opacity:0}
    : slide ? {transform:'translateY(100%)'}
    : {opacity:0,transform:sheet.dataset.mode === 'about' ? 'translateY(16px) scale(.935)' : 'translateY(8px) scale(.96)'};
  const shown = reduce.matches ? {opacity:1} : {opacity:1,transform:'none'};
  const now = getComputedStyle(sheet);
  const from = exit || returning ? {opacity:now.opacity,transform:now.transform} : closed;
  const shadeFrom = Number(getComputedStyle(dimmer).opacity);
  stopSheetMotion();
  sheet.style.transform = '';
  dimmer.style.opacity = exit ? 0 : 1;
  const timing = {
    duration:reduce.matches ? 120 : slide ? (exit || returning ? 250 : 395) : (exit ? 155 : 260),
    easing:getComputedStyle(document.documentElement).getPropertyValue(slide ? '--ease-drawer' : '--ease-out').trim(),
    fill:'both'
  };
  sheetAnimation = sheet.animate([from,exit ? closed : shown],timing);
  shadeAnimation = dimmer.animate({opacity:[shadeFrom,exit ? 0 : 1]},timing);
  sheetAnimation.onfinish = () => {
    if (exit) {
      sheet.close();
      closing = false;
    }
    stopSheetMotion();
  };
}
function dismissSheet() {
  if (closing || !sheet.open) return;
  pull = null;
  sheetMotion(true);
}
$('tracks').onclick = showTracks;
$('dismiss').onclick = dismissSheet;
sheet.addEventListener('cancel',e => {e.preventDefault();dismissSheet()});
sheet.addEventListener('pointerdown',e => {
  if (e.target !== sheet) return;
  const r = sheet.getBoundingClientRect();
  if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dismissSheet();
});

// Grab the sheet at its current position even during the entrance animation.
sheet.addEventListener('pointerdown', e => {
  if (!handle.contains(e.target) && !e.target.closest('#about')) return;
  if (closing || !e.isPrimary || e.button !== 0 || e.target.closest('button') || !isDrawer() || pull) return;
  const transform = getComputedStyle(sheet).transform;
  const offset = transform === 'none' ? 0 : new DOMMatrix(transform).m42;
  pull = { id:e.pointerId, y:e.clientY, time:e.timeStamp, dy:offset, height:sheet.offsetHeight, velocity:0 };
  if (!reduce.matches) {
    dimmer.style.opacity = getComputedStyle(dimmer).opacity;
    sheet.style.transform = transform;
    stopSheetMotion();
  }
  sheet.setPointerCapture(e.pointerId);
});
sheet.addEventListener('touchmove', e => {
  if (pull && e.touches.length === 1 && e.cancelable) e.preventDefault();
}, captureGesture);
sheet.addEventListener('pointermove', e => {
  if (!pull || e.pointerId !== pull.id) return;
  const dy = e.clientY - pull.y;
  pull.velocity = dy / Math.max(8, e.timeStamp - pull.time);
  pull.dy = clamp(pull.dy + dy, 0, pull.height);
  pull.y = e.clientY;
  pull.time = e.timeStamp;
  if (!reduce.matches) {
    sheet.style.transform = 'translateY(' + pull.dy + 'px)';
    dimmer.style.opacity = 1 - pull.dy / pull.height;
  }
});
function releaseSheet(e) {
  if (!pull || e.pointerId !== pull.id) return;
  const {dy,time,height,velocity} = pull;
  pull = null;
  const speed = e.timeStamp - time < 65 ? velocity : 0;
  const close = e.type === 'pointerup' && speed > -.11 &&
    (dy > height * .24 || (dy > 32 && speed > .52));
  sheetMotion(close,true);
}
for (const type of ['pointerup','pointercancel','lostpointercapture']) sheet.addEventListener(type, releaseSheet);

if (shelfView) buildShelf();
resize();
showDetails(selected);
if (!wash && background !== 'static') {
  // Rendering is optional. The shelf works without WebGL or the extra module.
  import('./art.js?v=15').then(({ createArt }) => {
    artLayer = createArt(releases[selected], reduce, background, query.has('compare'));
    if (details.inert) artLayer?.hold();
  }).catch(() => { /* Keep the static background. */ });
}
// Keep the sleeve closed while its disc is still decoding on a cold load.
// Never delay interaction or replay the intro after the user starts browsing.
if (!reduce.matches) {
  const {sleeve, print} = nodes[opening];
  Promise.allSettled([sleeve.firstChild.decode(), print.decode()]).then(openSleeve);
}
function openSleeve() {
  const start = performance.now();
  function enter(now) {
    if (intro === 1) return;
    const t = clamp((now - start) / 280, 0, 1);
    intro = 1 - (1 - t) ** 3;
    paint();
    if (t < 1) requestAnimationFrame(enter);
  }
  requestAnimationFrame(enter);
}

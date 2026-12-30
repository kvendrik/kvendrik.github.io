import releases from './records.js?v=15';

const $ = id => document.getElementById(id);
const stage = $('stage'), shelf = $('shelf'), sheet = $('sheet');
const surface = document.querySelector('main'), details = $('details');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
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
  album.setAttribute('aria-haspopup','dialog');
  album.dataset.index = i;
  album.setAttribute('aria-label', r.title + ' by ' + r.artist);
  album.innerHTML = '<span class="disc"><img draggable="false" alt="" src="/vinyl/' + r.id + '/disc.webp"></span>' +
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

let step, spacing, depth, width;
let frame = 0, drag = null, wheelEnd, wheelActive = false;
let intro = reduce.matches ? 1 : 0;
const title = r => r.title + ' — ' + r.artist;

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
  const target = departure.visibility * (1 - t * t * (3 - 2 * t));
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
function restoreDetails(changed) {
  cancelAnimationFrame(poseFrame);
  departure = null;
  details.inert = false;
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
}
function showDetails(index) {
  const prior = nodes[selected].album;
  const album = nodes[index].album;
  backdrop(index);
  // Grabbing a passing cover can give it focus even after it moves offscreen.
  if (shelf.contains(document.activeElement) && album !== document.activeElement) {
    album.focus({preventScroll:true});
  }
  if (prior === album && album.classList.contains('open')) {
    if (details.inert) restoreDetails(false);
    return;
  }
  prior.tabIndex = -1;
  prior.classList.remove('open');
  prior.removeAttribute('aria-current');
  prior.setAttribute('aria-label',title(releases[selected]));
  selected = index;
  const r = releases[index];
  album.tabIndex = 0;
  album.classList.add('open');
  album.setAttribute('aria-current','true');
  album.setAttribute('aria-label','View tracks for ' + title(r));
  $('album').textContent = r.title;
  $('byline').classList.toggle('long', r.artist.length > 21);
  $('byline').innerHTML = '<b>' + r.artist + '</b><span class="year"><span class="dot">·</span>' + r.year +
    '</span><span class="count"><span class="dot">·</span>' + r.sides.flat().length + ' tracks</span>';
  fitNames();
  $('listen').href = r.spotify;
  $('tracks').setAttribute('aria-label','Show ' + r.title + ' track list');
  restoreDetails(true);
}

// Fractional distance is the single source of truth for both the shelf and the
// vinyl. Dragging, reversing, interrupting a snap and letting go use the same pose.
function paint() {
  if (departure) scrubDetails();
  for (const [i, {album, sleeve, disc, print}] of nodes.entries()) {
    const d = distance(i - position);
    const t = Math.abs(d), turn = Math.min(t, 1);
    if (t > 2.78) {
      if (album.style.visibility !== 'hidden') album.style.visibility = 'hidden';
      continue;
    }
    const x = Math.sign(d) * (turn * spacing + Math.max(0, t - 1) * width * .54);
    const angle = reduce.matches ? 0 : -Math.sign(d) * turn * 43;
    const opacity = Math.max(0, 1 - .53 * turn - .265 * Math.max(0,t - 1));
    album.style.transform = 'translate3d(' + x + 'px,0,0) perspective(' + depth + 'px) rotateY(' + angle + 'deg) scale(' + (1 - .235 * turn - .12 * Math.max(0,t-1)) + ')';
    album.style.zIndex = String(Math.round(100 - t * 30));
    album.style.opacity = opacity;
    album.style.visibility = 'visible';

    const reveal = (i === opening ? intro : 1) * (1 - turn) ** 2 * (1 + turn);
    sleeve.style.transform = 'translate3d(' + (-29 * reveal) + '%,0,0)';
    disc.style.transform = 'translate3d(' + (32.8 * reveal) + '%,0,0)';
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
  width = nodes[0].album.offsetWidth;
  depth = width * 2.55;
  spacing = Math.min(width * 1.23, Math.max(width * 1.08, stage.clientWidth * .438));
  step = Math.min(spacing * .5, stage.clientWidth * .27, 210);
  paint();
}
new ResizeObserver(resize).observe(stage);
let snapFeedback;
function confirmSnap(album) {
  // The pointer type is already known here. Hybrid devices can report
  // a fine primary pointer even when this particular gesture was touch.
  try {
    if (navigator.vibrate?.(16)) return;
  } catch { /* The host may disallow vibration. */ }
  if (reduce.matches) return;
  // Give the sleeve a small, interruptible settle where vibration is absent.
  snapFeedback = album.animate([
    {scale: '1'}, {scale: '.988', offset: .32}, {scale: '1'}
  ], {duration: 170, easing: 'ease-out'});
}
function cancel() {
  snapFeedback?.cancel();
  snapFeedback = null;
  cancelAnimationFrame(frame);
  frame = 0;
  clearTimeout(wheelEnd);
  wheelActive = false;
}
function settle(target, { instant = false, touch = false, speed = 0 } = {}) {
  cancel();
  goal = Math.round(target);
  const index = wrap(goal), from = position;
  if (Math.abs(from - goal) > .001 && !instant && !reduce.matches) hideDetails();
  const finish = () => {
    frame = 0;
    // Keep the unwrapped distance through the last paint, including the wrap back to the first album.
    position = goal;
    paint();
    position = goal = index;
    const changed = selected !== index;
    if (changed) intro = 1;
    showDetails(index);
    if (touch && changed) confirmSnap(nodes[index].album);
    const hash = '#' + releases[index].id;
    if (location.hash !== hash) history.replaceState(null, '', hash);
  };
  if (instant || reduce.matches || Math.abs(from - goal) < .001) return finish();

  // Carry release velocity into the spring, capped to avoid crossing the stop.
  const damping = 1 - .2, omega = -Math.log(.001) / (.5 * damping);
  const wd = omega * Math.sqrt(1 - damping * damping), start = performance.now();
  const velocity = clamp(speed * 1000 / (step * (goal - from)), 0, damping * omega);
  function tick(now) {
    const t = Math.max(0, (now - start) / 1000);
    const residual = Math.exp(-damping * omega * t) *
      (Math.cos(wd * t) + (damping * omega - velocity) / wd * Math.sin(wd * t));
    if (t >= .5 || residual <= 0 || Math.abs((goal - from) * residual) * spacing < .5) return finish();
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

// An edge swipe can become Back/Forward before the first move. Only claim
// single touches near the edges of the shelf, leaving controls and zoom alone.
const captureGesture = {capture:true, passive:false};
surface.addEventListener('touchstart', e => {
  if (!e.cancelable || e.touches.length !== 1 || sheet.open || e.target.closest('.actions')) return;
  if (window.visualViewport?.scale > 1) return;
  const x = e.touches[0].clientX;
  const edge = Math.min(44, innerWidth * .1);
  if (x <= edge || x >= innerWidth - edge) e.preventDefault();
}, captureGesture);
surface.addEventListener('touchmove', e => {
  if (e.touches.length === 1 && e.cancelable) e.preventDefault();
}, captureGesture);
surface.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0 || drag || sheet.open || e.target.closest('.actions')) return;
  cancel();
  const button = e.target.closest('.record');
  if (button && !details.inert) button.classList.add('pressed');
  drag = {
    id:e.pointerId, x:e.clientX, start:e.clientX, y:e.clientY, origin:position, time:e.timeStamp,
    button, velocity:0, moved:false,
    touch:e.pointerType === 'touch'
  };
  surface.setPointerCapture(e.pointerId);
});
surface.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = drag.start - e.clientX;
  if (!drag.moved && Math.abs(dx) < 4) return;
  if (!drag.moved) {
    drag.moved = true;
    drag.button?.classList.remove('pressed');
    stage.classList.add('dragging');
    hideDetails();
  }
  const dt = e.timeStamp - drag.time;
  if (dt > 0) {
    const sample = (drag.x - e.clientX) / Math.max(8, dt);
    // Drop stale momentum on a change of direction or after holding still.
    drag.velocity = dt > 80 || sample * drag.velocity < 0
      ? sample : .4 * drag.velocity + .6 * sample;
  }
  drag.x = e.clientX;
  drag.time = e.timeStamp;
  position = drag.origin + dx / step;
  paint();
});
function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  d.button?.classList.remove('pressed');
  stage.classList.remove('dragging');
  if (surface.hasPointerCapture(e.pointerId)) surface.releasePointerCapture(e.pointerId);
  if (e.type !== 'pointerup') return settle(position + distance(selected - position));
  if (!d.moved) {
    if (!d.button || Math.abs(d.y - e.clientY) > 8) return settle(position);
    const choice = Number(d.button.dataset.index);
    if (choice === selected && !details.inert) return showTracks();
    return choose(choice, d);
  }
  const speed = e.timeStamp - d.time > 65 ? 0 : d.velocity;
  settle(position + clamp(speed * 60 / step, -.36, .36), {touch:d.touch, speed});
}
for (const type of ['pointerup','pointercancel','lostpointercapture']) surface.addEventListener(type, endDrag);
stage.addEventListener('click', e => {
  if (e.detail !== 0) return;
  const choice = e.target.closest('[data-index]')?.dataset.index;
  if (choice === undefined) return;
  if (+choice === selected) showTracks();
  else choose(+choice, {instant:true});
});
addEventListener('wheel', e => {
  if (sheet.open || e.ctrlKey || e.metaKey) return;
  // Claim the first cancelable trackpad event, even before a measurable
  // delta or while a pointer drag already controls the shelf.
  if (e.cancelable) e.preventDefault();
  if (drag) return;
  const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  if (!delta) return;
  if (!wheelActive && (e.deltaMode !== 0 || [100,120].includes(Math.abs(delta)))) {
    advance(Math.sign(delta));
    return;
  }
  if (!wheelActive) {
    cancel();
    hideDetails();
    wheelActive = true;
  }
  position += clamp(delta * (e.deltaMode ? 30 : 1) / step, -.87, .87);
  paint();
  clearTimeout(wheelEnd);
  wheelEnd = setTimeout(() => settle(position), 100);
}, captureGesture);
addEventListener('keydown', e => {
  if (sheet.open || drag || e.altKey || e.metaKey || e.ctrlKey) return;
  const opts = {instant:true};
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') advance(e.key==='ArrowRight' ? 1 : -1,opts);
  else if (e.key === 'Home' || e.key === 'End') choose(e.key==='Home'?0:count-1,opts);
  else return;
  e.preventDefault();
});
addEventListener('hashchange', () => {
  if (sheet.open) dismissSheet();
  if (drag) endDrag({type:'pointercancel',pointerId:drag.id});
  choose(initial());
});
const time = t => Math.floor(t/60) + ':' + String(t%60).padStart(2,'0');
function showTracks() {
  if (sheet.open || details.inert || drag) return;
  const r = releases[selected], songs = $('songs');
  const duration = r.sides.flat().reduce((s,track) => s+track[1],0);
  $('mini').src = art(r);
  $('sheetTitle').textContent = r.title;
  $('summary').textContent = r.artist + ' · ' + r.year + ' · ' + Math.round(duration/60) + ' min';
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
  sheet.showModal();
  songs.scrollTop=0;
  sheetMotion(false);
}
const dimmer = $('dimmer');
const handle = sheet.querySelector('.sheet-head');
const phone = matchMedia('(max-width:700px)');
let sheetAnimation, shadeAnimation, pull;

function stopSheetMotion() {
  sheetAnimation?.cancel();
  shadeAnimation?.cancel();
}
function sheetMotion(exit, returning = false) {
  const slide = phone.matches && !reduce.matches;
  const closed = reduce.matches ? {opacity:0}
    : slide ? {transform:'translateY(100%)'}
    : {opacity:0,transform:'translateY(8px) scale(.96)'};
  const shown = reduce.matches ? {opacity:1} : {opacity:1,transform:'none'};
  const now = getComputedStyle(sheet);
  const from = exit || returning ? {opacity:now.opacity,transform:now.transform} : closed;
  const shadeFrom = Number(getComputedStyle(dimmer).opacity);
  stopSheetMotion();
  sheet.style.transform = '';
  dimmer.style.opacity = exit ? 0 : 1;
  const timing = {
    duration:reduce.matches ? 150 : slide ? (exit || returning ? 250 : 380) : (exit ? 160 : 200),
    easing:getComputedStyle(document.documentElement).getPropertyValue(slide ? '--ease-drawer' : '--ease-out').trim(),
    fill:'both'
  };
  sheetAnimation = sheet.animate([from,exit ? closed : shown],timing);
  shadeAnimation = dimmer.animate({opacity:[shadeFrom,exit ? 0 : 1]},timing);
  sheetAnimation.onfinish = () => {
    if (exit) sheet.close();
    stopSheetMotion();
  };
}
function dismissSheet() {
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
handle.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0 || e.target.closest('button') || !phone.matches || pull) return;
  const transform = getComputedStyle(sheet).transform;
  const offset = transform === 'none' ? 0 : new DOMMatrix(transform).m42;
  pull = { id:e.pointerId, y:e.clientY, time:e.timeStamp, dy:offset, height:sheet.offsetHeight, velocity:0 };
  if (!reduce.matches) {
    dimmer.style.opacity = getComputedStyle(dimmer).opacity;
    sheet.style.transform = transform;
    stopSheetMotion();
  }
  handle.setPointerCapture(e.pointerId);
});
handle.addEventListener('pointermove', e => {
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
for (const type of ['pointerup','pointercancel','lostpointercapture']) handle.addEventListener(type, releaseSheet);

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

import releases from './records.js';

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
const nodes = releases.map((r, i) => {
  const bg = new Image();
  bg.src = art(r);
  bg.alt = '';
  $('wash').append(bg);
  const album = document.createElement('button');
  album.type = 'button';
  album.tabIndex = -1;
  album.className = 'record';
  album.dataset.index = i;
  album.setAttribute('aria-label', r.title + ' by ' + r.artist);
  album.innerHTML = '<span class="disc"><img draggable="false" alt="" src="/vinyl/' + r.id + '/disc.webp"></span>' +
    '<span class="sleeve"><img draggable="false" alt="" src="' + art(r) + '"></span>';
  shelf.append(album);
  return {
    album, bg,
    sleeve: album.querySelector('.sleeve'),
    disc: album.querySelector('.disc'),
    print: album.querySelector('.disc img')
  };
});

let position = initial(), goal = position, selected = position, preview = selected;
let step, spacing, depth, width;
let frame = 0, drag = null, wheelEnd, wheelActive = false;
let intro = reduce.matches ? 1 : 0;
const studioUrl = r => '/studio/?project=vinyl&asset=model%3A' + r.id;
const title = r => r.title + ' — ' + r.artist;

// Leave the space below the sleeve intact. Only the artwork changes during a drag.
function hideDetails() {
  details.inert = true;
}
function showDetails(index) {
  const prior = nodes[selected].album;
  const album = nodes[index].album;
  const refocus = prior === document.activeElement;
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
  if (refocus && prior !== album) album.focus({preventScroll:true});
  $('album').textContent = r.title;
  $('byline').innerHTML = '<b>' + r.artist + '</b><span>·</span>' + r.year + '<span>·</span>' + r.sides.flat().length + ' tracks';
  $('listen').href = r.spotify;
  $('inspect').href = studioUrl(r);
  $('tracks').setAttribute('aria-label','Show ' + r.title + ' track list');
  document.title = title(r) + ' · On Rotation';
  details.inert = false;
}

// Fractional distance is the single source of truth for both the shelf and the
// vinyl. Dragging, reversing, interrupting a snap and letting go use the same pose.
function paint() {
  preview = wrap(Math.round(position));
  for (const [i, {album, bg, sleeve, disc, print}] of nodes.entries()) {
    bg.classList.toggle('current', i === preview);
    const d = distance(i - position);
    const t = Math.abs(d), turn = Math.min(t, 1);
    const x = Math.sign(d) * (turn * spacing + Math.max(0, t - 1) * width * .54);
    const angle = reduce.matches ? 0 : -Math.sign(d) * turn * 43;
    const opacity = t >= 2.8 ? 0 : Math.max(0, 1 - .53 * turn - .265 * Math.max(0,t - 1));
    album.style.transform = 'translate3d(' + x + 'px,0,0) perspective(' + depth + 'px) rotateY(' + angle + 'deg) scale(' + (1 - .235 * turn - .12 * Math.max(0,t-1)) + ')';
    album.style.zIndex = String(Math.round(100 - t * 30));
    album.style.opacity = opacity;
    album.style.visibility = t > 2.78 ? 'hidden' : 'visible';

    const reveal = intro * (1 - turn) ** 2 * (1 + turn);
    sleeve.style.transform = 'translate3d(' + (-29 * reveal) + '%,0,0)';
    disc.style.transform = 'translate3d(' + (32.8 * reveal) + '%,0,0)';
    print.style.transform = 'rotate(' + (reduce.matches ? 0 : -21 * (1 - reveal)) + 'deg)';
    sleeve.style.setProperty('--shade', Math.min(1, reveal * 4));
  }
}
function resize() {
  width = nodes[0].album.offsetWidth;
  depth = width * 2.55;
  spacing = Math.min(width * 1.23, Math.max(width * 1.08, stage.clientWidth * .438));
  step = Math.min(spacing * .5, stage.clientWidth * .27, 210);
  paint();
}
new ResizeObserver(resize).observe(stage);
function pulse() {
  if (reduce.matches || !matchMedia('(any-pointer: coarse)').matches) return;
  navigator.vibrate?.(9);
}
function cancel() {
  cancelAnimationFrame(frame);
  frame = 0;
  clearTimeout(wheelEnd);
  wheelActive = false;
}
function settle(target, { instant = false, touch = false } = {}) {
  cancel();
  goal = Math.round(target);
  const index = wrap(goal), from = position;
  if (Math.abs(from - goal) > .001 && !instant && !reduce.matches) hideDetails();
  const finish = () => {
    frame = 0;
    position = goal = index;
    paint();
    if (touch && selected !== index) pulse();
    showDetails(index);
    const hash = '#' + releases[index].id;
    if (location.hash !== hash) history.replaceState(null, '', hash);
  };
  if (instant || reduce.matches || Math.abs(from - goal) < .001) return finish();

  // Damped spring with a 0.5 s envelope and 0.2 bounce. Release the sleeve
  // as soon as the record comes to rest. A new drag takes over mid-flight.
  const damping = 1 - .2, omega = -Math.log(.001) / (.5 * damping);
  const wd = omega * Math.sqrt(1 - damping * damping), start = performance.now();
  function tick(now) {
    const t = Math.max(0, (now - start) / 1000);
    const residual = Math.exp(-damping * omega * t) *
      (Math.cos(wd * t) + damping * omega / wd * Math.sin(wd * t));
    if (t >= .5 || residual < .01) return finish();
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

// Keep one-finger swipes on the shelf, including diagonal drags in Safari.
// Pinch zoom and the independently scrollable track sheet remain native.
surface.addEventListener('touchmove', e => {
  if (e.touches.length === 1 && e.cancelable) e.preventDefault();
}, {passive:false});
surface.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0 || drag || sheet.open || e.target.closest('.actions')) return;
  cancel();
  drag = {
    id:e.pointerId, x:e.clientX, start:e.clientX, y:e.clientY, origin:position, time:e.timeStamp,
    choice:e.target.closest('[data-index]')?.dataset.index, velocity:0, moved:false,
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
    stage.classList.add('dragging');
    hideDetails();
  }
  const dt = e.timeStamp - drag.time;
  if (dt > 0) drag.velocity = .4 * drag.velocity + .6 * (drag.x - e.clientX) / dt;
  drag.x = e.clientX;
  drag.time = e.timeStamp;
  position = drag.origin + dx / step;
  paint();
});
function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  stage.classList.remove('dragging');
  if (surface.hasPointerCapture(e.pointerId)) surface.releasePointerCapture(e.pointerId);
  if (e.type !== 'pointerup') return settle(position);
  if (!d.moved) {
    if (d.choice === undefined || Math.abs(d.y - e.clientY) > 8) return settle(position);
    if (+d.choice === selected && Math.abs(position-selected) < .01) return showTracks();
    return choose(+d.choice, d);
  }
  const speed = e.timeStamp - d.time > 90 ? 0 : d.velocity;
  settle(position + clamp(speed * 60 / step, -.36, .36), d);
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
  if (sheet.open || drag || e.ctrlKey || e.metaKey) return;
  const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  if (!delta) return;
  e.preventDefault();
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
}, {passive:false});
addEventListener('keydown', e => {
  if (sheet.open || drag || e.altKey || e.metaKey || e.ctrlKey) return;
  const opts = {instant:true};
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') advance(e.key==='ArrowRight' ? 1 : -1,opts);
  else if (e.key === 'Home' || e.key === 'End') choose(e.key==='Home'?0:count-1,opts);
  else return;
  e.preventDefault();
});
addEventListener('hashchange', () => choose(initial()));
const time = t => Math.floor(t/60) + ':' + String(t%60).padStart(2,'0');
function showTracks() {
  if (sheet.open) return;
  choose(preview,{instant:true});
  const r = releases[selected], songs = $('songs');
  const duration = r.sides.flat().reduce((s,track) => s+track[1],0);
  $('mini').src = art(r);
  $('sheetTitle').textContent = r.title;
  $('summary').textContent = r.artist + ' · ' + r.year + ' · ' + Math.round(duration/60) + ' min';
  $('pressing').textContent = [r.variant, r.format, r.rpm+' RPM',r.concept && 'Concept pressing'].filter(Boolean).join(' · ');
  songs.replaceChildren();
  r.sides.forEach((side,i) => {
    const header = document.createElement('h3');
    const letter = 'ABCD'[i];
    header.textContent = 'Side ' + letter;
    const list = document.createElement('ol');
    side.forEach(([name,duration],n) => {
      const row = document.createElement('li');
      const index = document.createElement('span'), runtime = document.createElement('span');
      index.textContent = letter + (n+1);
      runtime.textContent = time(duration);
      row.append(index,name,runtime);
      list.append(row);
    });
    songs.append(header,list);
  });
  sheet.showModal();
  songs.scrollTop=0;
  sheetMotion(false);
}
let sheetAnimation;
function sheetMotion(exit, startAt) {
  const phone = matchMedia('(max-width:700px)').matches;
  const closed = reduce.matches ? {opacity:0} : phone ? {transform:'translateY(100%)'} : {opacity:0,transform:'scale(.96) translateY(8px)'};
  const shown = reduce.matches ? {opacity:1} : {opacity:1,transform:'none'};
  const now = getComputedStyle(sheet);
  const from = startAt || (exit ? {opacity:now.opacity,transform:now.transform} : closed);
  sheetAnimation?.cancel();
  sheet.style.transform = '';
  sheetAnimation = sheet.animate([from,exit ? closed : shown],{
    duration:reduce.matches ? 150 : phone ? (exit?250:380) : (exit?160:200),
    easing:getComputedStyle(document.documentElement).getPropertyValue(phone?'--ease-drawer':'--ease-out').trim()
  });
  if (exit) sheetAnimation.onfinish = () => sheet.close();
}
$('tracks').onclick = showTracks;
$('dismiss').onclick = () => sheetMotion(true);
sheet.addEventListener('cancel',e => {e.preventDefault();sheetMotion(true)});
sheet.addEventListener('pointerdown',e => {
  if (e.target !== sheet) return;
  const r = sheet.getBoundingClientRect();
  if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) sheetMotion(true);
});
const handle = sheet.querySelector('.sheet-head');
let pull;
handle.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0 || e.target.closest('button') ||
      !matchMedia('(max-width:700px)').matches) return;
  pull = { id:e.pointerId, y:e.clientY, start:e.timeStamp, dy:0 };
  handle.setPointerCapture(e.pointerId);
});
handle.addEventListener('pointermove', e => {
  if (!pull || e.pointerId !== pull.id) return;
  pull.dy = Math.max(0, e.clientY - pull.y);
  if (!reduce.matches) sheet.style.transform = 'translateY(' + pull.dy + 'px)';
});
function releaseSheet(e) {
  if (!pull || e.pointerId !== pull.id) return;
  const {dy,start} = pull;
  pull = null;
  const close = e.type === 'pointerup' && (dy > sheet.offsetHeight * .24 || (dy > 32 && dy/(e.timeStamp - start) > .52));
  sheetMotion(close,{opacity:1,transform:getComputedStyle(sheet).transform});
}
handle.addEventListener('pointerup', releaseSheet);
handle.addEventListener('pointercancel', releaseSheet);
handle.addEventListener('lostpointercapture', releaseSheet);

resize();
showDetails(selected);
if (!reduce.matches) {
  const start = performance.now();
  function enter(now) {
    const t = clamp((now - start) / 280, 0, 1);
    intro = 1 - (1 - t) ** 3;
    paint();
    if (t < 1) requestAnimationFrame(enter);
  }
  requestAnimationFrame(enter);
}

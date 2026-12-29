import releases from './records.js';

const $ = id => document.getElementById(id);
const stage = $('stage'), shelf = $('shelf'), sheet = $('sheet'), strip = $('strip');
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
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = 'tile';
  tile.dataset.index = i;
  tile.setAttribute('aria-label', r.title + ' by ' + r.artist);
  tile.title = r.title;
  tile.append(bg.cloneNode());
  tile.firstChild.removeAttribute('class');
  strip.append(tile);
  return { album, tile, bg };
});
const marker = document.createElement('span');
marker.className = 'marker';
marker.setAttribute('aria-hidden', 'true');
strip.append(marker);

let position = initial(), goal = position, selected = position, preview = -1;
let step, spacing, tileSize, depth, width;
let frame = 0, drag = null, wheelEnd, wheelActive = false;
let lastPulse = -1;
const studioUrl = r => '/studio/?project=vinyl&asset=model%3A' + r.id;
const title = r => r.title + ' — ' + r.artist;
function textFor(i) {
  if (preview === i) return;
  preview = i;
  const r = releases[i];
  for (const [j, node] of nodes.entries()) {
    node.bg.classList.toggle('current', i === j);
    if (i === j) node.tile.setAttribute('aria-current', 'true');
    else node.tile.removeAttribute('aria-current');
  }
  $('album').textContent = r.title;
  $('byline').innerHTML = '<b>' + r.artist + '</b><span>·</span>' + r.year + '<span>·</span>' + r.sides.flat().length + ' tracks';
  $('listen').href = r.spotify;
  $('studio').href = $('inspect').href = studioUrl(r);
  $('tracks').setAttribute('aria-label', 'Show ' + r.title + ' track list');
}

// The shelf wraps. The small strip always represents the original track order.
function paint() {
  const focus = wrap(Math.round(position));
  textFor(focus);
  for (const [i, {album}] of nodes.entries()) {
    const d = distance(i - position);
    const t = Math.abs(d), turn = Math.min(t, 1);
    const x = Math.sign(d) * (turn * spacing + Math.max(0, t - 1) * width * .54);
    const angle = reduce.matches ? 0 : -Math.sign(d) * turn * 43;
    const opacity = t >= 2.8 ? 0 : Math.max(0, 1 - .53 * turn - .265 * Math.max(0,t - 1));
    album.style.transform = 'translate3d(' + x + 'px,0,0) perspective(' + depth + 'px) rotateY(' + angle + 'deg) scale(' + (1 - .235 * turn - .12 * Math.max(0,t-1)) + ')';
    album.style.zIndex = String(Math.round(100 - t * 30));
    album.style.opacity = opacity;
    album.style.visibility = t > 2.78 ? 'hidden' : 'visible';
  }
  const cursor = clamp(focus + distance(position - focus),0,count-1);
  marker.style.transform = 'translate3d(' + (cursor * tileSize) + 'px,-50%,0)';
}
function resize() {
  width = nodes[0].album.offsetWidth;
  depth = width * 2.55;
  spacing = Math.min(width * 1.23, Math.max(width * 1.08, stage.clientWidth * .438));
  step = Math.min(spacing, stage.clientWidth * .59);
  tileSize = strip.clientWidth / count;
  marker.style.width = tileSize + 'px';
  paint();
}
new ResizeObserver(resize).observe(stage);
function closeSleeves() {
  document.body.classList.add('moving');
  nodes[selected].album.setAttribute('aria-label', title(releases[selected]));
  for (const {album} of nodes) album.classList.remove('open');
}
function openSleeve(i) {
  document.body.classList.remove('moving');
  nodes[i].album.classList.add('open');
  nodes[i].album.setAttribute('aria-label','View tracks for ' + releases[i].title);
  document.title = title(releases[i]) + ' · On Rotation';
}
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
  if (index !== selected) closeSleeves();
  const finish = () => {
    frame = 0;
    position = goal = index;
    selected = index;
    paint();
    openSleeve(index);
    if (touch && lastPulse !== index) pulse();
    lastPulse = index;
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

function bindDrag(el, timeline) {
  el.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    cancel();
    drag = {
      id:e.pointerId, x:e.clientX, start:e.clientX, origin:position, time:e.timeStamp,
      choice:e.target.closest('[data-index]')?.dataset.index, velocity:0, moved:false, el,
      left:strip.getBoundingClientRect().left, touch:e.pointerType === 'touch'
    };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId || drag.el !== el) return;
    const dx = drag.start - e.clientX;
    if (!drag.moved && Math.abs(dx) < 4) return;
    if (!drag.moved) {
      drag.moved = true;
      stage.classList.add('dragging');
      closeSleeves();
    }
    const dt = e.timeStamp - drag.time;
    if (dt > 0) drag.velocity = .4 * drag.velocity + .6 * (drag.x - e.clientX) / dt;
    drag.x = e.clientX;
    drag.time = e.timeStamp;
    position = timeline
      ? clamp((e.clientX - drag.left) / tileSize - .5, 0, count - 1)
      : drag.origin + dx / step;
    paint();
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id || drag.el !== el) return;
    const d = drag;
    drag = null;
    stage.classList.remove('dragging');
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    if (e.type !== 'pointerup') return settle(position);
    if (!d.moved) {
      if (d.choice === undefined) return settle(position);
      if (!timeline && +d.choice === selected && Math.abs(position-selected) < .01) return showTracks();
      return choose(+d.choice, d);
    }
    const speed = timeline || e.timeStamp - d.time > 90 ? 0 : d.velocity;
    settle(position + clamp(speed * 105 / step, -.46, .46), d);
  };
  for (const type of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(type, end);
  el.addEventListener('click', e => {
    if (e.detail !== 0) return;
    const choice = e.target.closest('[data-index]')?.dataset.index;
    if (choice === undefined) return;
    if (!timeline && +choice === selected) showTracks();
    else choose(+choice, {instant:true});
  });
}
bindDrag(stage, false);
bindDrag(strip, true);
$('prev').onclick = e => advance(-1, {instant:e.detail===0, touch:e.pointerType==='touch'});
$('next').onclick = e => advance(1, {instant:e.detail===0, touch:e.pointerType==='touch'});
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
    closeSleeves();
    wheelActive = true;
  }
  position += clamp(delta * (e.deltaMode ? 30 : 1) / Math.min(step,310), -.87, .87);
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
  if (strip.contains(document.activeElement)) nodes[selected].tile.focus({preventScroll:true});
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
let notifyTimer;
$('send').onclick = async () => {
  const r = releases[preview];
  const url = new URL('#'+r.id,location.href).href;
  try {
    if (navigator.share) return await navigator.share({title:title(r),url});
    await navigator.clipboard.writeText(url);
    $('notice').textContent = 'Album link copied';
    $('notice').classList.add('visible');
    clearTimeout(notifyTimer);
    notifyTimer = setTimeout(() => $('notice').classList.remove('visible'),1800);
  } catch (e) {
    if (e.name !== 'AbortError') prompt('Copy album link',url);
  }
};
resize();
lastPulse = selected;
requestAnimationFrame(() => requestAnimationFrame(() => openSleeve(selected)));

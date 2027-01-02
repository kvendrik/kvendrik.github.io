import { configureGong } from './gong.js';
import { configureHealth } from './health.js';
import { configureSheet } from './sheets.js';
import { Session, lengths, maxIndex, clamp, duration, clockText } from './clock.js';
import { scrubPosition, releaseMotion } from './scrub.js';
import { makeReadout } from './digits.js';
import { createHalo } from './halo.js';
import { createAudio } from './sound.js';
import { loadTemplate, sessionPlayer } from './playback.js';

const $ = id => document.getElementById(id);
const body = document.body;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function read(key) { try { return localStorage.getItem('meditation.' + key) } catch { return null } }
function save(key, val) { try { localStorage.setItem('meditation.' + key, val) } catch {} }

let index = lengths.indexOf(Number(read('seconds')));
if (index < 0) index = lengths.indexOf(600);
const stateKey = 'meditation.current';
function restore() {
  try { return Session.restore(JSON.parse(sessionStorage.getItem(stateKey)), Date.now()) }
  catch { return null }
}
function checkpoint() {
  try {
    if (session.mode !== 'ready') sessionStorage.setItem(stateKey, JSON.stringify(session));
    else sessionStorage.removeItem(stateKey);
  } catch {}
}
let session = restore() || new Session(lengths[index]);
index = lengths.indexOf(session.target);
let timer, fadeTimer, wake, waking = false;
let gesture, adjusting = false, finishWheel, wheelIndex;
let lastText;
const draw = makeReadout($('digits'), reduce);
const time = $('time');
let feedbackTimer;
function notify(text) {
  clearTimeout(feedbackTimer);
  $('feedback').textContent = text;
  $('feedback').classList.add('visible');
  feedbackTimer = setTimeout(() => $('feedback').classList.remove('visible'),2700);
}
const media = $('media');
const template = loadTemplate(media);
const fallback = createAudio(() => {
  $('audioError').hidden = false;
  if (!$('sound').open) notify('Sound could not play in this browser.');
});
const halo = createHalo($('halo'));
const clicks = $('tick');
const audio = sessionPlayer(media, template, fallback, () =>
  notify('Keep this page visible for the gong in this browser.'));

async function keepAwake() {
  const running = session.mode === 'running' && !document.hidden;
  if (!running && wake) {
    wake.release().catch(() => {});
    wake = null;
  } else if (running && navigator.wakeLock && !wake && !waking) {
    waking = true;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (session.mode === 'running' && !document.hidden) {
        wake = lock;
        lock.addEventListener('release', () => { if (wake === lock) wake = null });
      } else lock.release().catch(() => {});
    } catch { /* A screen lock may be unavailable in low power mode. */ }
    finally { waking = false }
  }
}

function describe(sec, over, text) {
  if (text === lastText) return;
  $('clock').textContent = text;
  if (session.mode === 'ready' || adjusting) {
    time.setAttribute('aria-valuenow', sec);
    time.setAttribute('aria-valuetext', duration(sec));
  } else {
    time.setAttribute('aria-label', duration(sec) + (over ? ' past the gong' : ''));
  }
  document.title = session.mode === 'ready' ? 'Meditation' : text + ' · Meditation';
  lastText = text;
}
function show(sec, over, snap = false) {
  const text = clockText(sec, over);
  draw(text, sec, { scrub: adjusting, snap });
  describe(sec, over, text);
}
function update(snap = false) {
  clearTimeout(timer);
  if (adjusting) return;
  const { sec, over, ring, remaining } = session.frame(Date.now());
  show(sec, over, snap);
  if (ring) {
    if (gong.enabled) audio.ring();
    checkpoint();
    halo.strike();
    $('status').textContent = 'Time is up. Counting extra time.';
  }
  if (session.mode === 'running') {
    const fraction = ((remaining % 1000) + 1000) % 1000;
    timer = setTimeout(update, (fraction || 1000) + 2);
  }
}
function controls() {
  const changed = body.dataset.mode !== session.mode;
  if (changed) body.dataset.mode = session.mode;
  const running = session.mode === 'running', paused = session.mode === 'paused';
  $('session').inert = running || adjusting;
  if (!running) $('session').classList.toggle('idle',!paused);
  // The time itself is adjustable by keyboard and assistive technology.
  const editable = session.mode === 'ready' || adjusting;
  const role = editable ? 'slider' : 'timer';
  if (time.getAttribute('role') !== role) {
    lastText = null;
    time.setAttribute('role', role);
    if (editable) {
      time.tabIndex = 0;
      time.setAttribute('aria-label', 'Meditation length');
      time.setAttribute('aria-valuemin', lengths[0]);
      time.setAttribute('aria-valuemax', lengths[maxIndex]);
    } else {
      for (const attr of ['tabindex','aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext']) {
        time.removeAttribute(attr);
      }
    }
  }
  health.update(paused && session.active >= 1000);
  if (!changed) return;
  $('actionLabel').textContent = running ? 'Tap to pause' : paused ? 'Tap to resume' : 'Tap to start';
  clearTimeout(fadeTimer);
  body.classList.remove('rest');
  if (running) {
    // Let the hint clear the path of the first rolling second.
    const remaining = session.remaining(Date.now());
    const next = ((remaining % 1000) + 1000) % 1000 || 1000;
    fadeTimer = setTimeout(() => body.classList.add('rest'), Math.max(0,next-250));
  }
}
function armGong(sync = false) {
  const elapsed = session.elapsed(Date.now());
  const remaining = session.target * 1000 - elapsed;
  if (!gong.enabled || remaining <= 0) return;
  if (sync) audio.sync(remaining,gong.intervalMs,elapsed);
  else audio.schedule(remaining,gong.intervalMs,elapsed);
}
function resume() {
  session.start(Date.now());
  armGong();
  $('status').textContent = 'Meditation started';
}
function toggle() {
  if (adjusting) commit();
  if (session.mode === 'running') {
    update();
    session.pause(Date.now());
    audio.unschedule();
    $('status').textContent = 'Paused';
  } else resume();
  checkpoint();
  lastText = null;
  controls();
  update();
  keepAwake();
}
// A pointer is handled by the stage (including a drag starting on the label).
// Keyboard activation and assistive technologies dispatch a standalone click.
$('action').addEventListener('click', e => { if (!e.detail) toggle() });
$('reset').addEventListener('click', () => {
  audio.silence();
  session = new Session(lengths[index]);
  health.reset();
  checkpoint();
  lastText = null;
  controls();
  update();
  keepAwake();
  $('status').textContent = 'Reset to ' + duration(session.target);
});
function reconcile() {
  if (document.hidden && gesture) cancelGesture();
  if (document.hidden && adjusting) commit();
  if (!document.hidden && session.mode === 'running') {
    update(true);
    if (!adjusting && !session.rang) armGong(true);
  }
  keepAwake();
}
document.addEventListener('visibilitychange',reconcile);
window.addEventListener('pageshow',reconcile);
window.addEventListener('pagehide',checkpoint);

// A cached entry page can still point at an older set of asset URLs. Check
// only on cached visits. Never replace a session, a drag or an open sheet.
window.addEventListener('pageshow', async event => {
  const build = document.documentElement.dataset.meditationBuild;
  const idle = () => session.mode === 'ready' && !document.hidden &&
    !gesture && !adjusting && !document.querySelector('dialog[open]');
  const navigation = performance.getEntriesByType('navigation')[0];
  if (!build || !idle() || (!event.persisted && navigation?.transferSize !== 0)) return;
  try {
    const response = await fetch('version.json?check=' + Date.now(), {cache:'no-store'});
    if (!response.ok) return;
    const {build:latest} = await response.json();
    const url = new URL(location.href);
    if (!idle() || !/^[0-9a-f]{12}$/.test(latest) || latest === build || latest === url.searchParams.get('v')) return;
    url.searchParams.set('v',latest);
    location.replace(url);
  } catch { /* The cached timer still works offline. */ }
});

// Keep the full fractional position so a drag can interrupt a glide.
let position = index;
let gap = clamp(window.innerWidth*.04,14,20);
window.addEventListener('resize', () => { gap = clamp(window.innerWidth*.04,14,20) });
function previewAt(value) {
  position = value;
  const step = clamp(value,0,maxIndex);
  const lo = Math.floor(step);
  draw.seek(lengths[lo], lengths[Math.ceil(step)], step-lo);
  describe(lengths[index], false, clockText(lengths[index]));
}
function adjust(value, touch = false, discrete = false) {
  if (!adjusting) {
    adjusting = true;
    clearTimeout(timer);
    audio.unschedule();
    body.classList.add('adjust');
    controls();
  }
  const bounded = clamp(value,0,maxIndex);
  const target = Math.round(bounded);
  if (target !== index) {
    const major = lengths[target] % 300 === 0 || target === 0 || target === maxIndex;
    const minute = lengths[target] % 60 === 0;
    audio.tap(major, touch, clicks.checked, minute);
    index = target;
  }
  if (discrete) {
    position = index;
    show(lengths[index],false);
  } else previewAt(bounded);
}
// Slow scrubs land on the nearest step. A deliberate flick keeps moving
// briefly, with one final resting position and no overshoot at the ends.
let coasting = 0, flicking = false;
function stopCoast() {
  if (coasting) cancelAnimationFrame(coasting);
  coasting = 0;
  flicking = false;
}
function release(velocity = 0) {
  clearTimeout(finishWheel);
  wheelIndex = undefined;
  const motion = releaseMotion(position,velocity,gap);
  flicking = motion.target !== index;
  if (!motion.duration || reduce.matches || document.hidden) return commit();
  const start = performance.now();
  function frame(now) {
    const elapsed = Math.max(0,now-start);
    const value = motion.at(elapsed);
    if (flicking) adjust(value,true);
    else previewAt(value);
    if (elapsed >= motion.duration || reduce.matches) commit();
    else coasting = requestAnimationFrame(frame);
  }
  coasting = requestAnimationFrame(frame);
}
function commit(cancel = false) {
  stopCoast();
  clearTimeout(finishWheel);
  wheelIndex = undefined;
  if (!adjusting) return;
  adjusting = false;
  if (cancel) index = lengths.indexOf(session.target);
  else {
    session.setTarget(lengths[index], Date.now());
    save('seconds', session.target);
    checkpoint();
  }
  position = index;
  body.classList.remove('adjust');
  lastText = null;
  controls();
  if (session.mode === 'running' && !session.rang) armGong();
  update();
}
const stage = $('stage');
function onControl(target) { return !!target.closest('button, a, input') }
function canScrub(target) {
  const control = target.closest('button, a, input');
  return !control || control === $('action');
}
stage.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !canScrub(event.target)) return;
  if (!event.isPrimary) { cancelGesture(); return }
  // A tap stops a flick without starting the timer. A drag can take over mid-roll.
  const interrupted = flicking;
  if (coasting && session.mode === 'ready') stopCoast();
  else if (adjusting) commit();
  if (clicks.checked) audio.unlock();
  if (document.activeElement?.closest('button')) document.activeElement.blur();
  stage.setPointerCapture(event.pointerId);
  body.classList.add('contact');
  gesture = { id:event.pointerId, x:event.clientX, y:event.clientY, base:position,
    touch:event.pointerType !== 'mouse', at:event.timeStamp, interrupted };
});
function track(event) {
  if (!gesture || event.pointerId !== gesture.id) return;
  const position = scrubPosition(gesture,event.clientX,event.clientY,event.timeStamp,gap,session.mode === 'running');
  if (position !== null) adjust(position, gesture.touch);
}
stage.addEventListener('pointermove', track);
stage.addEventListener('pointerup', event => {
  if (!gesture || event.pointerId !== gesture.id) return;
  track(event);
  const g = gesture;
  gesture = null;
  body.classList.remove('contact');
  if (g.axis) {
    const v = event.timeStamp - g.at < 50 ? g.velocity : 0;
    release(g.touch && session.mode === 'ready' && !reduce.matches ? v : 0);
  } else if (g.interrupted) release();
  else {
    if (g.touch) audio.tap(false,true,false,session.mode !== 'running');
    toggle();
  }
});
function cancelGesture() {
  if (!gesture) return;
  gesture = null;
  body.classList.remove('contact');
  commit(true);
}
stage.addEventListener('pointercancel', cancelGesture);
stage.addEventListener('lostpointercapture', cancelGesture);
stage.addEventListener('contextmenu', event => event.preventDefault());
stage.addEventListener('wheel', event => {
  if (event.ctrlKey || gesture || !canScrub(event.target) || session.mode === 'running') return;
  event.preventDefault();
  const amount = Math.abs(event.deltaX)>Math.abs(event.deltaY) ? event.deltaX : -event.deltaY;
  if (!amount) return;
  if (coasting) stopCoast();
  if (wheelIndex === undefined) { wheelIndex = position; if (clicks.checked) audio.unlock() }
  // A notched mouse can send only whole steps, with no intermediate
  // positions. Give those the same short roll as an arrow-key press.
  const before = wheelIndex;
  wheelIndex = clamp(wheelIndex + clamp(amount / (event.deltaMode ? 3 : 55), -3, 3), 0,maxIndex);
  adjust(wheelIndex,false,Number.isInteger(before) && Number.isInteger(wheelIndex));
  clearTimeout(finishWheel);
  finishWheel = setTimeout(release,90);
}, {passive:false});
document.addEventListener('pointerdown', () => body.classList.remove('keys'), true);
document.addEventListener('wheel', () => body.classList.remove('keys'), { passive:true, capture:true });
document.addEventListener('keydown', event => {
  body.classList.add('keys');
  if (event.altKey || event.ctrlKey || event.metaKey || gesture || document.querySelector('dialog[open]')) return;
  if (event.key === ' ' || event.key === 'Enter') {
    if (onControl(event.target)) return;
    event.preventDefault();
    if (!event.repeat) toggle();
    return;
  }
  if (event.key === 'Escape' && session.mode === 'paused') return $('reset').click();
  const jump = event.shiftKey ? 10 : 1;
  const steps = { ArrowRight:jump, ArrowUp:jump, ArrowLeft:-jump, ArrowDown:-jump,
    PageUp:10, PageDown:-10, Home:-index, End:maxIndex-index };
  if (!Object.hasOwn(steps,event.key)) return;
  event.preventDefault();
  if (coasting || wheelIndex !== undefined) commit();
  if (clicks.checked) audio.unlock();
  adjust(index+steps[event.key],false,true);
  clearTimeout(finishWheel);
  finishWheel = setTimeout(commit,200);
});

const sheets = { health: configureSheet($('health')), sound: configureSheet($('sound')) };
function openSheet(id) {
  if (adjusting) commit();
  sheets[id]();
}
const gong = configureGong({read,save,audio,getSession:() => session,open:() => openSheet('sound')});
const full = $('fullButton');
full.hidden = !(document.fullscreenEnabled && document.documentElement.requestFullscreen);
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { notify('Full screen is unavailable in this browser.') }
};
document.addEventListener('fullscreenchange', () => {
  full.classList.toggle('full', !!document.fullscreenElement);
  full.title = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
  full.setAttribute('aria-label',full.title);
});

const health = configureHealth({
  appleMobile, read, save, getSession:() => session, checkpoint,
  open: () => openSheet('health')
});
// A discarded tab may be reloaded when the phone wakes up. Restore the
// original deadline and don't replay a closing sound from the past.
if (session.mode === 'running') {
  armGong();
  keepAwake();
}
controls();
update();
health.restore();

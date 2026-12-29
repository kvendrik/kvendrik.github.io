// The same controls move into the thumb bar on phones. Keep a single set of
// focus targets, shortcuts, review badges and state across orientation changes.
const $ = (id) => document.getElementById(id);
export const bottomBar = matchMedia('(max-width:640px) and (min-height:501px)');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

export function mountControls({ icon, drawer, step }) {
  const dock = $('dock');
  // Keyboard shortcuts open instantly, even on a phone with an attached keyboard.
  document.addEventListener('keydown', () => document.body.classList.add('keys'), true);
  document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);
  $('closeLibrary').innerHTML = $('closeReview').innerHTML = icon('close');
  $('growSheet').innerHTML = icon('up');

  for (const [id, delta] of [
    ['previous', -1],
    ['next', 1],
  ]) {
    $(id).innerHTML = icon(id);
    $(id).onclick = () => step(delta);
  }
  function place() {
    drawer(false);
    if (bottomBar.matches) {
      dock.prepend($('browse'));
      dock.append($('review'));
      $('review').innerHTML = icon('review') + 'Review';
    } else {
      document.querySelector('header').prepend($('browse'));
      $('share').before($('review'));
      $('review').textContent = 'Review';
    }
  }
  place();
  bottomBar.addEventListener('change', place);
  trackSheet(
    $('library'),
    document.querySelector('.library-head'),
    $('closeLibrary'),
    () => drawer(false),
    $('scrim'),
  );
  trackSheet($('sheet'), document.querySelector('.sheet-head'), $('closeReview'), () =>
    $('sheet').close(),
  );
}

// Listen only on the sheet header. The list, timeline and 3D canvas own their
// gestures. CSS handles entry and settling, native dialog handles focus/Escape.
function trackSheet(panel, handle, closeButton, dismiss, scrim) {
  let drag, timer;
  function reset() {
    clearTimeout(timer);
    timer = null;
    drag = null;
    panel.style.removeProperty('transform');
    panel.style.removeProperty('transition');
    if (scrim) scrim.style.removeProperty('opacity');
    else panel.style.removeProperty('--shade');
  }
  function shade(value) {
    if (scrim) scrim.style.opacity = value;
    else panel.style.setProperty('--shade', value);
  }
  const grow = scrim ? null : $('growSheet');
  function size(large) {
    panel.classList.toggle('large', large);
    grow.setAttribute('aria-expanded', String(large));
    grow.setAttribute('aria-label', large ? 'Collapse review' : 'Expand review');
  }
  // Measure only at the two resting heights. While dragging or settling,
  // change the transform alone so the preview never reflows on a touchmove.
  function snap(large) {
    const top = panel.getBoundingClientRect().top;
    panel.style.transition = 'none';
    size(large);
    panel.dispatchEvent(new Event('snap'));
    panel.style.transform = 'translateY(' + (top - panel.offsetTop) + 'px)';
    panel.getBoundingClientRect();
    reset();
  }
  if (grow) {
    grow.onclick = () => snap(!panel.classList.contains('large'));
    panel.addEventListener('close', () => size(false));
    bottomBar.addEventListener('change', () => {
      size(false);
      if (panel.open) panel.dispatchEvent(new Event('snap'));
    });
  }
  panel.addEventListener(scrim ? 'dismiss' : 'close', reset);
  bottomBar.addEventListener('change', reset);
  panel.addEventListener('transitionend', (event) => {
    if (event.target === panel && event.propertyName === 'transform' && !drag && timer) finish();
  });
  function finish() {
    dismiss();
    reset();
  }
  handle.addEventListener('pointerdown', (event) => {
    if (
      drag ||
      !bottomBar.matches ||
      !event.isPrimary ||
      event.button ||
      event.target.closest('button')
    )
      return;
    const matrix = getComputedStyle(panel).transform;
    const y = matrix === 'none' ? 0 : new DOMMatrixReadOnly(matrix).m42;
    clearTimeout(timer);
    timer = null;
    drag = {
      id: event.pointerId,
      start: event.clientY - y,
      y,
      at: event.timeStamp,
      speed: 0,
      height: panel.offsetHeight,
      headroom: grow && !panel.classList.contains('large') ? Math.max(0, panel.offsetTop - 48) : 0,
    };
    handle.setPointerCapture(event.pointerId);
    panel.style.transition = 'none';
    panel.style.transform = 'translateY(' + y + 'px)';
  });
  handle.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const y = event.clientY - drag.start;
    const delta = y - drag.y;
    if (!delta) return;
    drag.speed = delta / Math.max(8, event.timeStamp - drag.at);
    drag.at = event.timeStamp;
    drag.y = y;
    const limit = -drag.headroom;
    const shift = y < limit ? limit + (y - limit) * 0.14 : y;
    panel.style.transform = 'translateY(' + shift + 'px)';
    shade(Math.min(1, Math.max(0, 1 - y / drag.height)));
  });
  function release(event) {
    if (drag?.id !== event.pointerId) return;
    const { y, height, speed, at } = drag;
    const velocity = event.timeStamp - at > 55 ? 0 : speed;
    drag = null;
    if (event.type !== 'pointerup') return reset();
    if (grow && !panel.classList.contains('typing')) {
      const large = panel.classList.contains('large');
      if (!large && velocity < 0.2 && (y < -64 || (y < -16 && velocity < -0.32))) return snap(true);
      if (large && velocity > -0.2 && y < height * 0.55 &&
        (y > 64 || (y > 16 && velocity > 0.32))) return snap(false);
    }
    const close =
      velocity > -0.2 &&
      (y > height * 0.38 || (y > 16 && velocity > 0.32));
    if (reduce.matches) return close ? finish() : reset();
    if (!close) return reset();
    const ms = Math.max(90, Math.min(220, (height - y) / Math.max(1.6, velocity)));
    settle(ms);
  }
  function settle(ms) {
    clearTimeout(timer);
    panel.style.transition = 'transform ' + ms + 'ms var(--ease-out)';
    panel.style.transform = 'translateY(calc(100% + 40px))';
    shade(0);
    timer = setTimeout(finish, ms + 40);
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    handle.addEventListener(type, release);
  }
  closeButton.onclick = (event) => {
    if (!bottomBar.matches || reduce.matches || !event.detail) return finish();
    settle(200);
  };
}

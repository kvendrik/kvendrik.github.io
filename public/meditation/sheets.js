const mobile = matchMedia('(max-width: 600px)');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

export function configureSheet(dialog) {
  const grip = dialog.querySelector('.top');
  let drag = null;
  let closing = false;
  // Keep the bottom edge anchored as the interval picker or a new setup
  // step appears. Observe the content, never the outer height we animate.
  let resize, height;
  if (typeof ResizeObserver === 'function' && dialog.animate) {
    const observer = new ResizeObserver(() => {
      if (!dialog.open || closing || drag) return;
      const before = resize?.playState === 'running' ? dialog.offsetHeight : height;
      resize?.cancel();
      height = dialog.offsetHeight;
      if (!before || Math.abs(before-height)<2 || reduce.matches || document.body.classList.contains('keys')) return;
      resize = dialog.animate(
        [{height:before+'px', overflow:'hidden'}, {height:height+'px', overflow:'hidden'}],
        {duration:260,easing:'cubic-bezier(.22,1,.36,1)'}
      );
    });
    observer.observe(dialog.querySelector('section'));
  }
  function dismiss() {
    if (closing) return;
    closing = true;
    resize?.cancel();
    dialog.classList.remove('shown', 'dragging');
    dialog.style.transform = '';
    if (reduce.matches || document.body.classList.contains('keys')) return close();
    const timeout = setTimeout(finish, mobile.matches ? 330 : 225);
    function done(e) {
      if (e.target !== dialog || e.propertyName !== 'transform' || e.pseudoElement) return;
      finish();
    }
    function finish() {
      clearTimeout(timeout);
      dialog.removeEventListener('transitionend', done);
      close();
    }
    dialog.addEventListener('transitionend', done);
  }
  function close() {
    closing = false;
    dialog.close();
  }
  dialog.addEventListener('cancel', e => { e.preventDefault(); dismiss() });
  dialog.querySelector('form').addEventListener('submit', e => { e.preventDefault(); dismiss() });
  dialog.addEventListener('click', e => { if (e.target === dialog) dismiss() });
  grip.addEventListener('pointerdown', e => {
    if (!mobile.matches || closing || !e.isPrimary || e.button !== 0 || e.target.closest('button')) return;
    grip.setPointerCapture(e.pointerId);
    drag = { id:e.pointerId, start:e.clientY, y:e.clientY, time:performance.now(), speed:0 };
    dialog.classList.add('dragging');
  });
  grip.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const now = performance.now();
    const dy = e.clientY - drag.start;
    drag.speed = (e.clientY - drag.y)/Math.max(now - drag.time,8);
    drag.y = e.clientY;
    drag.time = now;
    if (!reduce.matches) dialog.style.transform = 'translateY(' + (dy < 0 ? -Math.sqrt(-dy) : dy) + 'px)';
  });
  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const speed = performance.now()-drag.time < 50 ? drag.speed : 0;
    const distance = drag.y - drag.start;
    drag = null;
    dialog.classList.remove('dragging');
    if (e.type === 'pointerup' && speed >= -.11 && (distance > dialog.offsetHeight*.28 || (distance > 12 && speed > .11))) dismiss();
    dialog.style.transform = '';
  }
  grip.addEventListener('pointerup', release);
  grip.addEventListener('lostpointercapture', release);
  grip.addEventListener('pointercancel', release);
  return () => {
    if (closing) return;
    dialog.showModal();
    dialog.scrollTop = 0;
    height = dialog.offsetHeight;
    dialog.classList.add('shown');
  };
}

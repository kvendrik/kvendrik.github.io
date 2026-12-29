// Portals owns the timeline, its local drafts and its copy format. The compact
// view gives touch users access to the same controls and keyboard shortcuts.
export function connectTimeline(doc, tools, focus, signal) {
  const panel = doc.querySelector('.tl-panel');
  if (!panel) {
    const observer = new MutationObserver(() => {
      if (!doc.querySelector('.tl-panel')) return;
      observer.disconnect();
      connectTimeline(doc, tools, focus, signal);
    });
    observer.observe(doc.body, { childList: true, subtree: true });
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
    return;
  }

  const bar = document.createElement('div');
  bar.className = 'timing';
  tools.prepend(bar);
  const win = doc.defaultView;
  const compact = win.matchMedia('(max-width: 760px), (max-height: 450px)');
  if (!panel.querySelector('.tr-name:not(.tr-name-ro)')) {
    bar.textContent = 'View only';
    return;
  }

  function button(id, label, title, action) {
    const b = document.createElement('button');
    b.id = id;
    b.textContent = label;
    b.title = title;
    b.setAttribute('aria-label', title);
    b.onclick = action;
    bar.append(b);
    return b;
  }

  function edit(on) {
    doc.body.classList.toggle('editing', on);
    tools.classList.toggle('editing', on);
    toggle.textContent = on ? 'Done' : 'Edit';
    toggle.title = on ? 'Done editing timeline' : 'Edit timeline';
    toggle.setAttribute('aria-label', toggle.title);
    if (on) focus(true);
    // On tablets, expanding the frame can reveal the full workshop editor.
    // Keep it expanded when switching to the workshop's own controls.
    else if (!wasFocused && compact.matches) focus(false);
  }

  let wasFocused;
  const toggle = button('timeline-edit', 'Edit', 'Edit timeline', () => {
    const on = !tools.classList.contains('editing');
    if (on) wasFocused = document.body.classList.contains('focus');
    edit(on);
  });

  // The inspector follows all layers. Reveal its first field after a tap,
  // without interrupting a scroll gesture or dragging a key out of view.
  panel.addEventListener('click', (event) => {
    if (!doc.body.classList.contains('editing') || !event.target.closest('.tr-name') ||
        event.target.closest('button')) return;
    const scroller = panel.querySelector('.tl-scroll');
    const field = scroller?.querySelector('.ti-num, .ti-select, .ti-head:only-child');
    if (!field) return;
    const delta = field.getBoundingClientRect().bottom - scroller.getBoundingClientRect().bottom;
    if (delta > 0) scroller.scrollTop += delta + 8;
  }, { signal });

  function shortcut(code, key, modifiers) {
    win.dispatchEvent(new win.KeyboardEvent('keydown', { code, key, ...modifiers }));
  }
  button('undo', 'Undo', 'Undo timing change', () => shortcut('KeyZ', 'z', { ctrlKey: true }));
  button('redo', 'Redo', 'Redo timing change', () => shortcut('KeyZ', 'z', { ctrlKey: true, shiftKey: true }));
  for (const [id, label, title, key] of [
    ['earlier', '−1f', 'Move selection one frame earlier', 'ArrowLeft'],
    ['later', '+1f', 'Move selection one frame later', 'ArrowRight'],
  ]) {
    button(id, label, title, () => shortcut(key, key, { altKey: true }));
  }

  function update() {
    bar.hidden = !compact.matches;
    if (!compact.matches && tools.classList.contains('editing')) edit(false);
    const ready = !!panel.querySelector('.tl-play:enabled');
    const selected = panel.querySelector('.tr-name.tr-sel:not(.tr-name-ro)');
    toggle.disabled = !ready && !tools.classList.contains('editing');
    for (const b of bar.querySelectorAll('#earlier,#later')) b.disabled = !ready || !selected;
  }
  update();
  compact.addEventListener('change', update, { signal });
  const observer = new MutationObserver(update);
  observer.observe(panel, { subtree: true, attributes: true, attributeFilter: ['class', 'disabled'] });
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
}

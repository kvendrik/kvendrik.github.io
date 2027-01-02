const $ = id => document.getElementById(id);
const check = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>';

const dateLabel = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});

export function projectPanel({ icon, copy, compact }) {
  const panel = $('projectIntro');
  const toggle = $('aboutProject');
  const link = $('game');
  const copyButton = $('copyGame');
  let project, folded = false, reset;
  // There is one live link. Keep it visible when the mobile Library is put away.
  function place() {
    const drawer = document.body.classList.contains('browse');
    const inLibrary = !compact.matches || drawer;
    const slot = inLibrary ? $('library') : document.body;
    if (panel.parentNode !== slot) {
      if (inLibrary) slot.querySelector('nav').before(panel);
      else $('shell').before(panel);
    }
    const expanded = !folded;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.title = (expanded ? 'Hide' : 'Show') + ' project details';
    panel.classList.toggle('folded', !expanded);
    panel.inert = !expanded;
    panel.classList.toggle('compact', !inLibrary);
  }
  toggle.onclick = () => {
    folded = !folded;
    place();
  };
  function resetCopy() {
    clearTimeout(reset);
    copyButton.innerHTML = icon('copy');
    copyButton.removeAttribute('data-done');
    copyButton.title = 'Copy live link';
    copyButton.setAttribute('aria-label', 'Copy live link for ' + project.label);
  }
  copyButton.onclick = async () => {
    const url = link.href;
    if (await copy(url) && url === link.href) {
      clearTimeout(reset);
      copyButton.innerHTML = check;
      copyButton.dataset.done = '';
      copyButton.setAttribute('aria-label', 'Link copied');
      reset = setTimeout(resetCopy, 1600);
    }
  };
  function show(p) {
    if (p === project) return;
    project = p;
    $('project').closest('.picker').dataset.label = p.label;
    const {info} = p;
    panel.hidden = toggle.hidden = !info || !p.game;
    if (panel.hidden) return;
    toggle.setAttribute('aria-label', 'About ' + p.label);
    $('projectTitle').textContent = p.label;
    $('projectGenre').textContent = info.genre;
    $('projectDescription').textContent = info.description;
    const updated = $('projectUpdated');
    updated.dateTime = info.updated;
    updated.textContent = dateLabel.format(new Date(info.updated));
    panel.classList.toggle('desktop-game', info.desktopOnly);
    link.href = p.game;
    const url = new URL(link.href);
    const address = url.host + url.pathname.replace(/\/$/, '');
    link.textContent = address;
    link.insertAdjacentHTML('beforeend', icon('open'));
    const action = info.action || 'Play ' + p.label;
    link.title = action + ' · ' + info.devices;
    link.setAttribute('aria-label', action + ' at ' + address + ' (new tab). ' + info.devices);
    resetCopy();
    const cover = $('projectCover');
    cover.classList.remove('loaded');
    cover.onload = () => cover.classList.add('loaded');
    cover.src = info.cover;
    folded = false;
    place();
  }
  return { show, place };
}

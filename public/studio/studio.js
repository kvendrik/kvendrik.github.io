import { projectPanel } from './project.js?v=2';
import { bottomBar, mountControls } from './mobile.js?v=2';
import { connectPiece } from './piece.js?v=1';
import { createReview } from './review.js?v=5';
import { connectTimeline } from './timeline.js?v=1';
import { icon } from './icons.js?v=5';
import { transport, waveform } from './playback.js?v=8';
import { connectControl, offerControl } from './control.js?v=1';
import { createTune, dialEdits } from './tune.js?v=1';

const $ = (id) => document.getElementById(id);
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const types = { model: 'Models', clip: 'Clips', sound: 'Sounds', voice: 'Voice' };
const compact = matchMedia('(max-width: 900px), (max-width: 1024px) and (max-height: 540px)');
const search = $('search'),
  list = $('list'),
  preview = $('preview');
let projects, project, asset, kind, session, timeout;
const resolve = (id) => project.assets.find((a) => a.id === id || a.set === id);
const lastAsset = new Map();
const review = createReview({ choose, copy, notify });
const drafts = new Map();
const key = (a) => JSON.stringify(['studio.v1', project.id, a.id, a.transcript]);
const draft = (a) => drafts.get(key(a)) ?? a.transcript;

function notify(message) {
  clearTimeout(timeout);
  const toast = $('toast');
  toast.textContent = message;
  toast.classList.add('visible');
  timeout = setTimeout(() => toast.classList.remove('visible'), 2200);
}
async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    if (!$('sheet').open) notify('Copied to clipboard');
    return true;
  } catch {
    const dialog = document.querySelector('dialog'),
      field = dialog.querySelector('textarea');
    field.value = value;
    dialog.showModal();
    field.select();
  }
}
function button(name, title, action) {
  const node = el('button');
  node.title = title;
  node.setAttribute('aria-label', title);
  node.innerHTML = icon(name);
  node.onclick = action ?? null;
  return node;
}
function external(url, title) {
  const node = el('a', title);
  node.setAttribute('aria-label', title);
  node.target = '_blank';
  node.rel = 'noopener';
  node.href = url;
  node.insertAdjacentHTML('beforeend', icon('open'));
  return node;
}
function drawer(open) {
  const returning = !open && document.body.classList.contains('browse') && bottomBar.matches;
  document.body.classList.toggle('browse', open);
  $('browse').setAttribute('aria-expanded', open);
  $('browse').innerHTML = bottomBar.matches ? icon('library') + 'Library' : icon(open ? 'close' : 'menu');
  const modal = open && bottomBar.matches;
  document.querySelector('header').inert = modal;
  $('dock').inert = modal;
  if (!open) $('library').dispatchEvent(new Event('dismiss'));
  if (modal) $('closeLibrary').focus({ preventScroll: true });
  document.querySelector('main').inert = open && compact.matches;
  if (open && !search.value && kind === asset?.kind) markRows(true);
  if (!open && document.activeElement === search) search.blur();
  if (!open && asset && !sequence.includes(asset)) {
    kind = asset.kind;
    search.value = '';
    showList();
  }
  if (!open && asset) syncSteps();
  if (returning) $('browse').focus({ preventScroll: true });
}
function focusStage(on) {
  document.body.classList.toggle('focus', on);
  const control = $('expand');
  control.innerHTML = icon(on ? 'shrink' : 'expand');
  control.title = on ? 'Exit focus' : 'Focus preview';
  control.setAttribute('aria-label', control.title);
}

// Walk the same grouped order shown in the library, including filtered results.
let sequence = [];
function syncSteps() {
  const pos = sequence.indexOf(asset);
  $('index').textContent = pos < 0 ? '—' : (pos + 1) + ' / ' + sequence.length;
  $('previous').disabled = pos <= 0;
  $('next').disabled = pos < 0 || pos + 1 >= sequence.length;
}
function step(delta) {
  const pos = sequence.indexOf(asset);
  if (pos >= 0 && sequence[pos + delta]) choose(sequence[pos + delta], { keepSearch: true });
}
function showList(reveal = false) {
  const query = search.value.trim().toLowerCase();
  document
    .querySelectorAll('nav button')
    .forEach((b) => b.setAttribute('aria-pressed', String(!query && b.dataset.kind === kind)));
  const groups = new Map();
  let total = 0;
  for (const a of project.assets) {
    const group = a.group ?? types[a.kind];
    if (
      query
        ? ![a.label, group, a.src, a.id, a.transcript, draft(a)]
            .join(' ')
            .toLowerCase()
            .includes(query)
        : a.kind !== kind
    )
      continue;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(a);
    total++;
  }
  const unit = query ? 'result' : kind === 'voice' ? 'line' : kind;
  $('count').textContent = total + ' ' + unit + (total === 1 ? '' : 's');
  sequence = [...groups.values()].flat();
  list.replaceChildren();
  if (!total) list.append(el('p', 'No matching assets.'));
  for (const [label, items] of groups) {
    const group = el('h2', label, 'tag');
    group.append(el('span', items.length));
    list.append(group);
    for (const a of items) {
      const row = el('button', null, 'item');
      row.dataset.id = a.id;
      const thumb = el('span', null, 'thumb');
      thumb.innerHTML = icon(a.kind);
      if (a.thumb) {
        const image = new Image();
        image.alt = '';
        image.src = a.thumb;
        image.onerror = () => (thumb.innerHTML = icon(a.kind));
        thumb.replaceChildren(image);
      }
      row.append(thumb, el('span', a.label));
      row.onclick = () => {
        if (a !== asset || !compact.matches) return choose(a, { keepSearch: !!query });
        // Returning to the selected asset should preserve a paused frame or camera.
        kind = asset.kind;
        drawer(false);
      };
      list.append(row);
    }
  }
  if (
    project.mixer &&
    project.music?.length &&
    (query ? ['music', ...project.music].join(' ').toLowerCase().includes(query) : kind === 'sound')
  ) {
    const music = el('div', null, 'music');
    list.querySelector('p')?.remove();
    music.append(
      external(project.mixer, 'Music in the workshop'),
      el('small', project.music.join(' · ')),
    );
    list.prepend(music);
  }
  markRows(reveal);
}
function markRows(reveal) {
  for (const row of list.querySelectorAll('button')) {
    const selected = row.dataset.id === asset.id;
    row.setAttribute('aria-current', selected);
    row.classList.toggle('edited', drafts.has(key(resolve(row.dataset.id))));
    if (selected && reveal) row.scrollIntoView({ block: 'nearest' });
  }
}
function updateEdits() {
  const edits = project.assets.filter((a) => a.kind === 'voice' && drafts.has(key(a)));
  const settings = Object.values(dialEdits(project.id));
  const total = edits.length + settings.length;
  $('edits').hidden = !total;
  const title = 'Copy edits (' + total + ')';
  $('edits').setAttribute('aria-label', title);
  $('edits').replaceChildren(el('span', title), el('span', 'Copy ' + total));
  $('edits').onclick = () =>
    copy(
      JSON.stringify(
        {
          project: project.id,
          edits: edits.map((a) => ({
            id: a.id,
            file: a.src,
            original: a.transcript,
            transcript: draft(a),
          })),
          settings: settings.length ? settings : undefined,
        },
        null,
        2,
      ),
    );
}
function transcript(a) {
  $('transcript').hidden = false;
  const field = $('text'),
    id = key(a);
  field.value = draft(a);
  function reflect() {
    const changed = drafts.has(id);
    $('reset').disabled = !changed;
    $('draft').textContent = changed ? 'Edited locally' : '';
    $('copy').disabled = !field.value.length;
  }
  reflect();
  field.oninput = () => {
    if (field.value === a.transcript) drafts.delete(id);
    else drafts.set(id, field.value);
    reflect();
    try {
      if (drafts.has(id)) localStorage.setItem(id, field.value);
      else localStorage.removeItem(id);
    } catch {
      $('draft').textContent = 'Session only';
    }
    updateEdits();
    markRows(false);
  };
  $('reset').onclick = () => {
    field.value = a.transcript;
    field.oninput();
  };
  $('copy').onclick = () => copy(field.value);
}

function showRelated(a) {
  const bar = $('related');
  bar.replaceChildren();
  bar.scrollLeft = 0;
  const ids = new Set([
    ...(a.related ?? []),
    ...(a.actions ?? []).map((action) => action.sound).filter(Boolean),
  ]);
  const links = [
    ...new Set([...ids].flatMap((id) => project.assets.filter((b) => b.id === id || b.set === id))),
  ];
  bar.hidden = !links.length;
  for (const b of links) {
    const item = el(
      'button',
      b.label.replace(/^Knife: (.)/, (_, c) => c.toUpperCase()),
    );
    item.insertAdjacentHTML('afterbegin', icon(b.kind));
    item.onclick = () => choose(b);
    bar.append(item);
  }
}
function finishedLoading(message = '') {
  $('stage').setAttribute('aria-busy', 'false');
  $('status').textContent = message;
}
function showAudio(a, signal) {
  const wave = el('div', null, 'wave');
  preview.append(wave);
  $('meta').append(el('span', a.src.split('/').pop()));
  if (a.kind === 'voice') transcript(a);
  const audio = new Audio();
  audio.preload = 'auto';
  audio.onloadedmetadata = () => {
    if (signal.aborted) return;
    finishedLoading();
    review.attach(transport({ audio, wave, signal, notify }));
  };
  audio.onerror = () => {
    if (signal.aborted) return;
    session.abort();
    finishedLoading('This recording could not be played.');
    $('status').append(button('reset', 'Retry', () => show(a)));
  };
  signal.addEventListener(
    'abort',
    () => {
      audio.onloadedmetadata = audio.onerror = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    },
    { once: true },
  );
  audio.src = a.src;
  waveform(wave, a.src, signal).catch(() => wave.remove());
}
// OrbitControls handles pointer gestures but ignores wheel events mid-drag.
// Cancel the browser's default pan and zoom only over the model surface.
function containModelGestures(root, signal, selector) {
  const prevent = (event) => {
    if (event.cancelable && (!selector || event.target.closest(selector))) event.preventDefault();
  };
  for (const type of ['touchmove', 'wheel', 'gesturestart', 'gesturechange']) {
    root.addEventListener(type, prevent, { passive: false, capture: true, signal });
  }
}
async function showModel(a, signal, position) {
  containModelGestures(preview, signal);
  const canvas = el('canvas');
  canvas.setAttribute('aria-label', a.label + '. Drag to orbit, scroll or pinch to zoom.');
  const poster = new Image();
  if (a.thumb) {
    poster.alt = '';
    poster.className = 'poster';
    poster.src = a.thumb;
    preview.append(poster);
  }
  preview.append(canvas);
  try {
    const { inspect } = await import('./viewer.js?v=3');
    if (signal.aborted) return;
    const viewer = await inspect(canvas, a, signal);
    if (signal.aborted) return;
    poster.remove();
    finishedLoading();
    const toggle = (name, title, initial) => {
      const control = button(name, title, () => {
        const on = control.getAttribute('aria-pressed') !== 'true';
        viewer[name](on);
        control.setAttribute('aria-pressed', on);
      });
      control.setAttribute('aria-pressed', initial);
      return control;
    };
    $('tools').prepend(
      toggle('grid', 'Floor grid', true),
      toggle('wire', 'Wireframe', false),
      button('reset', 'Reset camera', viewer.reset),
    );
    $('meta').prepend(el('span', viewer.triangles.toLocaleString('en-US') + ' triangles'));
    if (a.actions?.some((action) => !viewer.tracks.some((t) => t.clip?.name === action.clip))) {
      notify('Some actions are missing from this model.');
    }
    review.attach(transport({ viewer, signal, resolve, notify }));
  } catch (error) {
    if (signal.aborted) return;
    console.error(error);
    canvas.remove();
    poster.remove();
    if (a.thumb) {
      const still = new Image();
      still.src = a.thumb;
      still.alt = a.label;
      preview.append(still);
    }
    finishedLoading('3D preview unavailable. Check WebGL or the model file.');
    $('status').append(button('reset', 'Retry', () => show(a, { position })));
  }
}
// Any game page that describes itself in window.studio (see piece.js and llms.txt).
function showPiece(a, win, signal, position) {
  let control, tune, extras, hands;
  connectPiece(win, signal, (piece, first) => {
    if (!first) {
      control.refresh();
      tune.refresh();
      hands?.reflect();
      return;
    }
    finishedLoading();
    control = tune = undefined;
    $('tune')?.remove();
    $('tuneToggle')?.remove();
    const note = el('span');
    const describe = () => (note.textContent = piece.note ?? '');
    describe();
    $('meta').prepend(note);
    if (piece.camera?.reset)
      $('tools').prepend(button('reset', 'Reset camera', () => piece.camera.reset()));
    extras?.forEach((b) => b.remove());
    extras = (piece.tools ?? []).map((tool) => {
      const control = tool.icon ? button(tool.icon, tool.label) : el('button', tool.label, 'mode');
      const reflect = () => tool.on != null && control.setAttribute('aria-pressed', !!tool.on);
      control.onclick = async () => {
        await tool.run();
        reflect();
      };
      reflect();
      return control;
    });
    $('tools').prepend(...extras);
    tune = createTune({
      project, asset: a, piece, win, signal, notify,
      track: () => control?.track,
      changed: updateEdits,
    });
    control = transport({
      piece, win, signal, notify,
      edits: () => tune.edits,
      chosen() {
        describe();
        tune.refresh();
      },
    });
    review.attach(control);
    if (piece.control) {
      hands = connectControl({
        piece, signal, notify, focus: focusStage,
        before: () => control.play(false),
        after: () => control.refresh(),
      });
      // Someone chose to play while the recording was showing.
      if (position?.control) hands.start();
    }
  });
  // Space works wherever the focus is. The page keeps keys it handles itself.
  win.addEventListener('keydown', (e) => {
    if (!win.studio || win.studio.control?.on || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code !== 'Space' || e.target.closest?.('button,a,input,select,textarea')) return;
    e.preventDefault();
    $('play').click();
  }, { signal });
}
// A recording of a page, for devices that are too small or too slow to run it.
function showFilm(a, signal) {
  if (a.control) {
    offerControl(a.control, signal, () =>
      choose(a, { keepSearch: true, push: false, position: { mode: 'live', control: true } }));
  }
  const film = el('video');
  film.playsInline = true;
  film.preload = 'auto';
  film.poster = a.poster ?? a.thumb ?? '';
  film.setAttribute('aria-label', a.label);
  film.onloadedmetadata = () => {
    if (signal.aborted) return;
    finishedLoading();
    review.attach(transport({ video: film, signal, notify }));
  };
  film.onerror = () => {
    if (!signal.aborted) finishedLoading('This film could not be played.');
  };
  film.onclick = () => $('play').click();
  signal.addEventListener('abort', () => {
    film.onloadedmetadata = film.onerror = null;
    film.pause();
    film.removeAttribute('src');
    film.load();
  }, { once: true });
  film.src = a.film;
  preview.append(film);
}
function connectModels(frame, signal) {
  const win = frame.contentWindow;
  // The workshop replaces its own hash without emitting hashchange. Read its
  // selection after the picker, sidebar, toolbar or keyboard handler has run.
  function sync() {
    if (signal.aborted) return;
    const id = win.__modelsPage?.S.model;
    const next = id && resolve('model:' + id);
    if (next && next !== asset && next.workshop) choose(next, { modelFrame: frame });
  }
  const afterInput = () => requestAnimationFrame(sync);
  for (const type of ['change', 'click', 'keydown', 'hashchange']) {
    win.addEventListener(type, afterInput, { capture: true, signal });
  }
  sync();
}
function show(a, { position = null, modelFrame } = {}) {
  const canInspectMesh = a.kind === 'model' && a.src && a.frame;
  const mesh = canInspectMesh && position?.mesh === '1';
  // A phone starts with the recording. Elsewhere the page itself comes first.
  const film = a.film && a.frame && (position?.mode ? position.mode === 'film' : compact.matches);
  const frameSrc = modelFrame ? a.workshop : film ? null : a.frame;
  session?.abort();
  session = new AbortController();
  const { signal } = session;
  // Removing a live iframe resets its renderer, controls and keyboard focus.
  if (!modelFrame) preview.replaceChildren();
  $('meta').replaceChildren();
  $('tools').classList.remove('editing');
  $('tools').replaceChildren();
  $('transcript').hidden = true;
  if ($('toast').textContent === 'Copied to clipboard') $('toast').classList.remove('visible');
  $('stage').setAttribute('aria-busy', 'true');
  $('status').textContent = '';
  // Fast cached loads shouldn't flash a loading message between assets.
  const loading = setTimeout(() => {
    if ($('stage').getAttribute('aria-busy') === 'true') $('status').textContent = 'Loading…';
  }, 200);
  signal.addEventListener('abort', () => clearTimeout(loading), { once: true });
  $('eyebrow').textContent = a.kind + '  /  ' + (a.group ?? project.label);
  document.querySelector('h1').textContent = a.label;
  document.title = a.label + ' · ' + project.label + ' · Studio';
  $('stage').className = (frameSrc || film) && !mesh ? 'embedded' : a.kind;
  const expand = button('expand', 'Focus preview', () =>
    focusStage(!document.body.classList.contains('focus')),
  );
  expand.id = 'expand';
  $('tools').append(expand);
  focusStage(!!modelFrame && document.body.classList.contains('focus'));
  document.querySelector('main').scrollTop = 0;
  showRelated(a);
  review.start(project, a, signal, position);
  if (canInspectMesh) {
    const mode = el('button', mesh ? 'In game' : 'Raw mesh', 'mode');
    mode.onclick = () =>
      choose(a, { keepSearch: true, push: false, position: mesh ? null : { mesh: '1' } });
    $('tools').prepend(mode);
  }
  if (a.film && a.frame) {
    const mode = el('button', film ? 'Live' : 'Film', 'mode');
    mode.onclick = () =>
      choose(a, { keepSearch: true, push: false, position: { mode: film ? 'live' : 'film' } });
    $('tools').prepend(mode);
  }
  if (film) showFilm(a, signal);
  else if (frameSrc && !mesh) {
    $('tools').prepend(external(frameSrc, 'Open'));
    const frame = modelFrame ?? el('iframe');
    frame.title = a.label;
    let connection;
    signal.addEventListener('abort', () => connection?.abort(), { once: true });
    function connect() {
      if (signal.aborted) return;
      connection?.abort();
      $('tools').querySelector('.timing')?.remove();
      $('tools').classList.remove('editing');
      finishedLoading();
      // Adapt the embedded workshop only. The standalone game keeps its own controls.
      const doc = frame.contentDocument;
      if (doc && /^\/portals\/workshop\/(animations|models)\/$/.test(doc.location.pathname)) {
        if (!doc.querySelector('link[href^="/studio/portals.css"]')) {
          const sheet = doc.createElement('link');
          sheet.rel = 'stylesheet';
          sheet.href = '/studio/portals.css?v=4';
          doc.head.append(sheet);
        }
        connection = new AbortController();
        if (doc.location.pathname.endsWith('/animations/')) {
          connectTimeline(doc, $('tools'), focusStage, connection.signal);
          review.connect(doc, connection.signal);
        } else {
          containModelGestures(doc, connection.signal, '.mv-canvas');
          connectModels(frame, connection.signal);
        }
      } else if (doc) {
        connection = new AbortController();
        showPiece(a, doc.defaultView, connection.signal, position);
      }
    }
    frame.onload = connect;
    if (modelFrame) connect();
    else {
      frame.allow = 'fullscreen; autoplay';
      frame.src = frameSrc;
      preview.append(frame);
    }
  } else if (a.kind === 'model') {
    if (a.credit) $('meta').append(el('span', a.credit));
    if (a.workshop) $('meta').append(external(a.workshop, 'Workshop'));
    showModel(a, signal, position);
  } else showAudio(a, signal);
}
function choose(next, { keepSearch = false, push = true, position = null, modelFrame } = {}) {
  const refresh = kind !== next.kind || (!keepSearch && !!search.value) || !list.childElementCount;
  if (!keepSearch) search.value = '';
  kind = next.kind;
  asset = next;
  lastAsset.set(project.id, next.id);
  if (refresh) showList(true);
  else markRows(true);
  drawer(false);
  const url = new URL(location.href);
  url.hash = '';
  url.search = new URLSearchParams({ project: project.id, asset: next.id });
  if (position) {
    for (const field of ['t', 'rev', 'track', 'mesh', 'mode']) {
      if (position[field] != null) url.searchParams.set(field, position[field]);
    }
  }
  if (url.href !== location.href) history[push ? 'pushState' : 'replaceState']({}, '', url);
  document.querySelector('link[rel="canonical"]').href = url.href;
  if (installed) {
    try { localStorage.setItem('studio.resume', JSON.stringify([project.id, next.id])); } catch {}
  }
  show(next, { position, modelFrame });
}
function loadProject(p, id, push, position) {
  project = p;
  $('project').value = p.id;
  intro.show(p);
  $('credits').hidden = !p.credits;
  if (p.credits) $('credits').href = p.credits;
  for (const a of p.assets.filter((a) => a.kind === 'voice')) {
    try {
      const value = localStorage.getItem(key(a));
      if (value != null && value !== a.transcript) drafts.set(key(a), value);
    } catch {}
  }
  updateEdits();
  const nav = document.querySelector('nav');
  nav.replaceChildren();
  for (const [type, label] of Object.entries(types)) {
    const first = p.assets.find((a) => a.kind === type);
    if (!first) continue;
    const tab = button(type, label, () => {
      if (kind !== type && !document.body.classList.contains('browse')) choose(first);
      else {
        kind = type;
        search.value = '';
        showList(true);
        if (kind !== asset.kind) list.scrollTop = 0;
      }
    });
    tab.append(label);
    tab.dataset.kind = type;
    nav.append(tab);
  }
  kind = null;
  const target = id && resolve(id);
  if (id && !target) notify('Asset not found. Showing the project default.');
  choose(target || (p.initial && resolve(p.initial)) || p.assets[0], {
    push,
    position: target ? position : null,
  });
}
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function route() {
  const q = new URLSearchParams(location.search);
  if (installed && !q.size) {
    try {
      const [game, id] = JSON.parse(localStorage.getItem('studio.resume') || '[]');
      if (projects.some((p) => p.id === game && p.assets.some((a) => a.id === id))) {
        q.set('project', game);
        q.set('asset', id);
      }
    } catch {}
  }
  const match = projects.find((p) => p.id === q.get('project'));
  if (!match && q.has('project')) notify('Project not found. Showing the first project.');
  loadProject(match ?? projects[0], q.get('asset'), false, Object.fromEntries(q));
}

const intro = projectPanel({ icon, copy, compact });
mountControls({ icon, drawer, step });
$('share').innerHTML = icon('link') + '<span>Copy link</span>';
$('share').onclick = () => copy(review.link());
if (navigator.share) {
  $('send').innerHTML = icon('send');
  $('send').hidden = false;
  $('send').onclick = async () => {
    try {
      await navigator.share({ title: document.title, url: review.link() });
    } catch (error) {
      if (error.name !== 'AbortError') notify('Sharing unavailable. Use Copy link.');
    }
  };
}
$('endSearch').onclick = () => search.blur();
$('searchbar').insertAdjacentHTML('afterbegin', icon('search'));
search.oninput = () => {
  showList();
  list.scrollTop = 0;
};
search.onkeydown = (e) => {
  if (e.key === 'Enter' && !e.isComposing) list.querySelector('button')?.click();
};
$('browse').onclick = () => drawer(!document.body.classList.contains('browse'));
$('scrim').onclick = () => drawer(false);
compact.onchange = () => {
  intro.place();
  drawer(false);
};

// Mobile Safari pans the visual viewport when the keyboard appears. Keep the
// editor or the matching search results inside the visible part of the page.
const viewport = window.visualViewport;
function fitKeyboard() {
  const editing = document.activeElement === search || document.activeElement === $('text');
  // A tap blurs the field before click fires. Don't move the tapped row or
  // button under the finger until the viewport actually expands again.
  const reduced = (editing || document.body.classList.contains('keyboard')) &&
    viewport.scale === 1 && innerHeight - viewport.height > 100;
  const style = document.body.style;
  style.height = reduced ? viewport.height + 'px' : '';
  style.top = reduced ? viewport.offsetTop + 'px' : '';
  document.body.classList.toggle('keyboard', reduced);
  document.body.classList.toggle('short-keyboard', reduced && viewport.height < 250);
}
if (viewport) {
  viewport.addEventListener('resize', fitKeyboard);
  viewport.addEventListener('scroll', fitKeyboard);
  document.addEventListener('focusin', fitKeyboard);
  document.addEventListener('focusout', () => requestAnimationFrame(fitKeyboard));
}
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape' && $('tools').classList.contains('editing')) {
    $('timeline-edit').click();
    return;
  }
  if (e.key === 'Escape') {
    drawer(false);
    if ($('expand')) focusStage(false);
  }
  if (e.target.closest('input, textarea, select')) return;
  if (e.key === '/' && !$('tools').classList.contains('editing')) {
    e.preventDefault();
    if (compact.matches) {
      focusStage(false);
      drawer(true);
    }
    search.focus();
  }
  if (e.code === 'Space' && !e.target.closest('button,a') && !$('transport').hidden) {
    e.preventDefault();
    $('play').click();
  }
});

try {
  projects = await (await fetch('./catalog.json?v=2', { cache: 'no-cache' })).json();
  for (const p of projects) $('project').add(new Option(p.label, p.id));
  $('project').disabled = projects.length === 1;
  $('project').onchange = () => {
    const next = projects[$('project').selectedIndex];
    loadProject(next, lastAsset.get(next.id), true);
  };
  window.onpopstate = route;
  route();
} catch (error) {
  console.error(error);
  document.querySelector('h1').textContent = 'Studio could not load its catalog.';
  $('status').textContent = 'Check your connection.';
  $('status').append(button('reset', 'Retry', () => location.reload()));
}

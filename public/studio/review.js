import {
  capture,
  fps,
  frame,
  linkFor,
  markerHits,
  portalController,
  readable,
  reference,
  saveFrames,
  stamp,
  status,
} from './review-data.js?v=1';

const $ = (id) => document.getElementById(id);
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function button(label, action, cls) {
  const b = el('button', label, cls);
  b.onclick = action;
  return b;
}
function row(...nodes) {
  const r = el('div', null, 'r-row');
  r.append(...nodes);
  return r;
}
function select(label, options, value, action) {
  const field = el('select');
  field.setAttribute('aria-label', label);
  for (const [id, name] of options) field.add(new Option(name, id));
  field.value = value;
  field.onchange = () => action(field.value);
  return field;
}
const bytes = (n) =>
  n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : Math.ceil(n / 1024) + ' KB';

const labels = ['Notes', 'Timing', 'Compare', 'Inspect', 'Inbox'];
const states = ['Unreviewed', 'Needs changes', 'Approved'];
const colors = ['#7bdff6', '#ff966e'];

export function createReview({ choose, copy, notify }) {
  const sheet = $('sheet'),
    body = $('reviewBody'),
    tabs = $('reviewTabs');
  let session,
    project,
    asset,
    media,
    position,
    record,
    tab,
    filter = 'Pending';
  let store, storeKey, activeTrack, range, lastTime, lastPlaying, comparison, ghosts;
  let previousPose,
    capturing,
    running,
    referenceAudio,
    timer,
    tickId,
    rendering = 0;
  let ticks, tickObserver;
  const cuePool = new Map(),
    voices = new Set();
  let contextAudio;
  // Unlock Web Audio during a real tap, including the workshop's Play control.
  // Cues themselves may arrive much later, after user activation expires.
  function enableCues() {
    if (!cuePool.size) return;
    try {
      contextAudio ??= new AudioContext();
      if (contextAudio.state !== 'running') contextAudio.resume().catch(() => {});
      for (const [id, cue] of cuePool) {
        if (cue.ready) continue;
        cue.ready = fetch(cue.src, { signal: session })
          .then((r) => r.arrayBuffer())
          .then((bytes) => contextAudio.decodeAudioData(bytes))
          .catch((e) => {
            if (e.name !== 'AbortError') notify('Cue audio unavailable');
            return null;
          });
      }
    } catch {
      notify('Web Audio unavailable');
    }
  }
  function listenForCues(root, signal) {
    for (const type of ['pointerup', 'touchend', 'keydown', 'click']) {
      root.addEventListener(type, enableCues, { signal, capture: true, passive: true });
    }
  }
  let monitoring = false,
    sampleStart,
    samples = [],
    average,
    openDraft = '';
  const fallback = new Map();
  const current = () => (ghosts?.busy && !media.playing ? ghosts.at : (media?.time ?? 0));
  const track = () => media?.track ?? '';
  const point = () =>
    media
      ? {
          t: current(),
          frame: frame(current()),
          track: track(),
          rev: asset.revision,
          layer: media.layer?.(),
          camera: media.eye?.viewpoint(),
          mesh: !!(media.viewer && asset.frame),
        }
      : { rev: asset.revision };
  const link = (at = point()) => asset && linkFor(location.href, project.id, asset, at);
  const title = (t) => (media?.audio ? stamp(t) : readable(t));
  const refKey = () => JSON.stringify([project.id, asset.id, track()]);
  const itemState = (a) => status(store.items[a.id], a.revision);
  const pending = (a) => ['Changed', 'New', 'Needs changes'].includes(itemState(a));
  const refreshBadge = () => {
    const n = project.assets.filter(pending).length;
    $('review').classList.toggle('pending', !!n);
    $('review').title = n ? n + ' pending reviews' : 'Review asset';
  };
  function persist() {
    fallback.set(storeKey, store);
    try {
      localStorage.setItem(storeKey, JSON.stringify(store));
    } catch {
      message('Device storage unavailable. Changes last for this session.');
    }
    refreshBadge();
  }
  function message(text) {
    if (!sheet.open) return notify(text);
    $('reviewContext').textContent = text;
    clearTimeout(timer);
    timer = setTimeout(context, 3000);
  }
  function context() {
    $('reviewContext').textContent =
      project.label +
      '  /  ' +
      asset.revision.slice(0, 8) +
      (media ? '  ·  ' + title(current()) : '');
  }
  function readStore(p) {
    storeKey = 'studio.reviews.v1:' + p.id;
    let data;
    try {
      data = JSON.parse(localStorage.getItem(storeKey));
    } catch {}
    store = fallback.get(storeKey) ?? data ?? { items: {} };
    const seen = Object.keys(store.items).length > 0;
    for (const a of p.assets) {
      if (!Object.hasOwn(store.items, a.id)) {
        store.items[a.id] = { revision: a.revision, state: seen ? 'New' : 'Unreviewed', notes: [] };
      }
    }
    persist();
  }
  function setState(value) {
    record.state = value;
    record.revision = asset.revision;
    persist();
    render();
  }
  function feedback(notes) {
    if (!notes) {
      notes = openDraft.trim()
        ? [{ ...point(), text: openDraft.trim(), draft: true }, ...record.notes]
        : record.notes;
    }
    return JSON.stringify(
      {
        project: project.id,
        asset: asset.id,
        revision: asset.revision,
        status: itemState(asset),
        source: asset.src || asset.frame,
        link: link(),
        fps: media && !media.audio ? fps : undefined,
        notes: notes.map((n) => ({ ...n, link: link(n) })),
        transcript: asset.kind === 'voice' ? $('text').value : undefined,
        edits: media?.edits?.(),
        markers: trackData().markers,
        loop: range,
      },
      null,
      2,
    );
  }
  function send(text) {
    copy(text).then((ok) => {
      if (ok) message('Copied to clipboard');
    });
  }
  function trackData() {
    const key = JSON.stringify([asset.revision, track()]);
    record.timing ??= {};
    return (record.timing[key] ??= { markers: [] });
  }
  function rememberTiming() {
    trackData().range = range;
    persist();
    paintTicks();
    monitor();
  }
  function jump(at) {
    if (!media || at.t == null) return;
    media.play(false);
    const player = media;
    const go = () => {
      if (player !== media) return;
      if (at.camera) media.eye?.restore(at.camera);
      media.seek(Math.max(0, Math.min(media.duration, Number(at.t) || 0)));
    };
    // A page of a game can need a moment to bring up another take.
    const ready = at.track && media.select?.(at.track);
    if (ready?.then) ready.then(go);
    else go();
    if (at.rev && at.rev !== asset.revision) notify('This note is from an earlier revision.');
  }

  function start(p, a, signal, pos) {
    sheet.close();
    session = signal;
    listenForCues(document, signal);
    project = p;
    asset = a;
    position = pos;
    media = null;
    range = comparison = ghosts = previousPose = average = undefined;
    activeTrack = '';
    lastPlaying = monitoring = capturing = false;
    openDraft = '';
    readStore(p);
    record = store.items[a.id];
    $('review').disabled = false;
    signal.addEventListener(
      'abort',
      () => {
        running?.abort();
        cancelAnimationFrame(tickId);
        clearTimeout(timer);
        clearOverlay();
        stopAudio();
        tickObserver?.disconnect();
        ticks?.remove();
        cuePool.clear();
        $('reviewHUD')?.remove();
      },
      { once: true },
    );
  }
  function attach(controller) {
    media = controller;
    if (position) jump(position);
    position = null;
    changeTrack();
    if (sheet.open && !openDraft) {
      render();
      fit();
    }
    $('track').addEventListener('change', changeTrack, { signal: session });
  }
  function changeTrack() {
    activeTrack = track();
    clearOverlay();
    stopAudio();
    range = trackData().range;
    lastTime = current();
    lastPlaying = false;
    paintTicks();
    monitor();
  }
  function connect(doc, signal) {
    listenForCues(doc, signal);
    const ready = () => {
      if (signal.aborted) return;
      const player = portalController(doc);
      if (player) {
        attach(player);
        // Keep Studio's selected asset, URL and review target together.
        const switcher = doc.querySelector('.tl-clip select');
        switcher?.addEventListener(
          'change',
          () => {
            const next = project.assets.find((a) => a.id === 'clip:' + switcher.value);
            if (next && next !== asset) choose(next);
          },
          { signal },
        );
      } else if (doc.defaultView?.__timeline?.S.status !== 'error') {
        const id = setTimeout(ready, 150);
        signal.onabort = () => clearTimeout(id);
      }
    };
    ready();
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    if (media?.doc && media.playing) media.play(false);
    stopAudio();
  });
  function open(which = 'Notes') {
    if (!asset || session.aborted) return;
    const loopFinished = media?.playing && range && current() >= range[1];
    media?.play(false);
    if (loopFinished) media.seek(range[0]);
    stopAudio();
    tab = which;
    render();
    if (!sheet.open) sheet.showModal();
    fit();
  }
  function fit() {
    const view = window.visualViewport;
    if (!sheet.open || !view || view.scale !== 1) return;
    sheet.classList.toggle('typing', innerHeight - view.height > 100);
    sheet.style.setProperty('--visible', view.height + 'px');
    sheet.style.setProperty(
      '--lift',
      Math.max(0, innerHeight - view.height - view.offsetTop) + 'px',
    );
    // Fit the live stage into the area left by the sheet. Transforming it
    // preserves the renderer size, camera, playhead and reference alignment.
    const preview = $('preview');
    sheet.classList.toggle('has-player', !!media);
    document.body.classList.toggle('reviewing', !!media);
    if (!media || !preview.clientWidth) return;
    // Keep the small preview behind the expanded panel so it is already
    // aligned when the user pulls the panel back down.
    if (sheet.classList.contains('large')) return;
    preview.style.transform = '';
    const panel = sheet.getBoundingClientRect();
    const area = document.querySelector('main').getBoundingClientRect();
    const box = preview.getBoundingClientRect();
    const game = media.doc?.querySelector('#root')?.getBoundingClientRect();
    const w = game?.width || box.width,
      h = game?.height || box.height;
    const bottom = panel.left < area.left + 40;
    const width = (bottom ? area.right : panel.left) - area.left;
    // offsetTop ignores the sheet's animated entrance and any active drag.
    const height = (bottom ? sheet.offsetTop : area.bottom) - area.top;
    if (width <= 0 || height <= 0 || !h || !w) return;
    const scale = Math.min(
      1,
      width / w,
      (height / h) * (media.audio ? 1.8 : media.viewer ? 1.15 : 1),
    );
    const dx = area.left - box.left + (width - w * scale) / 2;
    const dy = area.top - box.top + (height - h * scale) / 2;
    preview.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')';
  }
  $('review').onclick = () => open();
  sheet.addEventListener('close', () => {
    running?.abort();
    sheet.classList.remove('typing');
    document.body.classList.remove('reviewing');
    $('preview').style.transform = '';
    stopAudio();
    monitor();
  });
  sheet.addEventListener('snap', fit);
  sheet.addEventListener('focusin', () => {
    requestAnimationFrame(() => {
      if (sheet.open && sheet.classList.contains('typing')) revealEditor();
    });
  });
  function revealEditor() {
    const field = document.activeElement;
    if (!body.contains(field) || !field.matches('textarea,input:not([type=range])')) return;
    const rect = body.getBoundingClientRect(), box = field.getBoundingClientRect();
    const margin = Math.min(60, Math.max(0, rect.height - box.height - 8));
    if (box.bottom + margin > rect.bottom) body.scrollTop += box.bottom + margin - rect.bottom;
    else if (box.top < rect.top) body.scrollTop -= rect.top - box.top;
  }
  window.visualViewport?.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('resize', () => {
    if (sheet.open && sheet.classList.contains('typing')) requestAnimationFrame(revealEditor);
  });
  window.visualViewport?.addEventListener('scroll', fit);
  sheet.addEventListener('click', (e) => {
    if (e.target !== sheet) return;
    const r = sheet.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      sheet.close();
  });
  const hint = (text) => body.append(el('p', text));
  const head = (text) => body.append(el('h3', text));
  function render() {
    const id = ++rendering;
    clearTimeout(timer);
    context();
    $('reviewTitle').textContent = asset.label;
    // Keep the controls mounted during tab changes so keyboard focus, active
    // presses and interrupted indicator motion survive a content refresh.
    if (!tabs.childElementCount) {
      for (const name of labels) {
        const b = button(name, () => {
          if (capturing) return;
          if (tab === name) { body.scrollTop = 0; return; }
          stopAudio();
          tab = name;
          render();
        });
        tabs.append(b);
      }
    }
    for (const b of tabs.children) b.setAttribute('aria-pressed', b.textContent === tab);
    tabs.style.setProperty('--active', labels.indexOf(tab));
    body.replaceChildren();
    body.scrollTop = 0;
    if (tab === 'Inbox') inbox();
    if (tab === 'Notes') notes();
    if (tab === 'Inspect') inspect();
    if (tab === 'Timing') timing();
    if (tab === 'Compare') compare(id);
  }

  function inbox() {
    const all = project.assets;
    const choices = {
      Pending: pending,
      Changed: (a) => itemState(a) === 'Changed',
      'Needs changes': (a) => itemState(a) === 'Needs changes',
      Approved: (a) => itemState(a) === 'Approved',
      Unreviewed: (a) => itemState(a) === 'Unreviewed',
      'With notes': (a) => store.items[a.id].notes.length,
      All: () => true,
    };
    const entries = all.filter(choices[filter]);
    body.append(
      select(
        'Filter inbox',
        Object.entries(choices).map(([k, test]) => [k, k + ' · ' + all.filter(test).length]),
        filter,
        (v) => {
          filter = v;
          render();
        },
      ),
    );
    if (!entries.length) {
      hint(
        filter === 'Pending'
          ? 'No pending changes. New files and updated revisions appear here after your first visit.'
          : 'No matches.',
      );
      body.append(
        button('Browse all assets', () => {
          filter = 'All';
          render();
        }),
      );
    }
    for (const a of entries) {
      const b = button(
        a.label,
        () => {
          sheet.close();
          choose(a);
        },
        'r-list',
      );
      b.append(el('small', a.kind + ' · ' + itemState(a)));
      body.append(b);
    }
  }

  function notes() {
    const selected = itemState(asset);
    const options = states.includes(selected) ? states : [selected, ...states];
    const state = select(
      'Review status',
      options.map((v) => [v, v]),
      selected,
      setState,
    );
    const text = el('textarea');
    text.rows = 3;
    text.className = 'review-note';
    text.value = openDraft;
    text.placeholder = media ? 'What should change at this moment?' : 'What should change?';
    text.setAttribute('aria-label', 'Review note');
    const add = button(
      'Add note',
      () => {
        if (!text.value.trim()) return;
        record.notes.unshift({
          ...point(),
          text: text.value.trim(),
          created: new Date().toISOString(),
        });
        openDraft = '';
        setState('Needs changes');
      },
      'r-primary',
    );
    add.disabled = !openDraft.trim();
    text.oninput = () => {
      openDraft = text.value;
      add.disabled = !openDraft.trim();
    };
    if (media) positionControls();
    body.append(
      row(
        state,
        button('Copy feedback', () => send(feedback())),
      ),
      text,
      row(
        add,
        button('Approve', () => setState('Approved')),
      ),
    );
    hint('Saved on this device. Use Copy feedback to share notes and timing.');
    for (const note of record.notes) {
      const item = el('article');
      const jumpTo = button(note.t == null ? 'Asset' : title(note.t), () => {
        jump(note);
        sheet.close();
      });
      jumpTo.disabled = !media || note.t == null;
      const remove = button('Delete', () => {
        if (remove.textContent !== 'Confirm') {
          remove.textContent = 'Confirm';
          return;
        }
        record.notes.splice(record.notes.indexOf(note), 1);
        persist();
        render();
      });
      item.append(
        row(
          jumpTo,
          button('Copy', () => send(feedback([note]))),
          remove,
        ),
        el('small', [note.layer, note.track, note.rev?.slice(0, 8)].filter(Boolean).join(' · ')),
        el('div', note.text, 'r-text'),
      );
      body.append(item);
    }
  }

  function inspect() {
    const stats = media?.viewer?.stats;
    const values = {
      'Source files': bytes(asset.bytes),
      'Asset ID': asset.id,
      Revision: asset.revision,
    };
    if (stats)
      Object.assign(values, {
        Triangles: stats.triangles.toLocaleString(),
        'Draw calls': stats.drawCalls,
        Textures: stats.textures,
        'Texture memory ≈': bytes(stats.textureBytes),
        'CPU render submit': stats.renderMs.toFixed(2) + ' ms',
      });
    if (media) values.Duration = stamp(media.duration);
    if (average)
      values['Playback frame time'] =
        average.toFixed(1) + ' ms · ' + Math.round(1000 / average) + ' fps';
    const list = el('dl');
    for (const [label, v] of Object.entries(values)) list.append(el('dt', label), el('dd', v));
    body.append(list);
    if (stats)
      hint(
        'Draw calls include the floor. Texture memory estimates RGBA and mipmaps. Render submission excludes GPU time.',
      );
    if (asset.frame)
      hint(
        'Source size includes the preview entry and indexed scripts. Runtime downloads can add more.',
      );
    if (media && !media.audio) body.append(button('Measure playback', measure));
    if (asset.kind === 'model' && asset.frame && asset.src && !stats)
      hint('Switch to Raw mesh for draw calls and texture estimates.');
    head('Used in');
    for (const level of asset.levels ?? []) {
      const a = el('a', level.label + ' ↗', 'r-list');
      a.href = '/portals/?level=' + encodeURIComponent(level.id);
      a.target = '_blank';
      a.rel = 'noopener';
      body.append(a, el('p', level.places.join(', ')));
    }
    const refs = project.assets.filter((a) => asset.usedBy.includes(a.id));
    if (refs.length) head('Linked from');
    for (const a of refs)
      body.append(
        button(
          a.label,
          () => {
            sheet.close();
            choose(a);
          },
          'r-list',
        ),
      );
    if (asset.references?.length) {
      head('Code and data');
      for (const file of asset.references) body.append(el('small', file));
    }
    if (!refs.length && !asset.levels?.length && !asset.references?.length)
      hint('No level or catalog references found. Runtime code can also use this asset.');
    const source = asset.src || asset.frame;
    body.append(button('Copy asset path', () => send(source)));
  }

  function positionControls() {
    const input = el('input');
    input.type = 'range';
    input.min = 0;
    input.max = Math.round(media.duration * fps);
    input.value = frame(current());
    input.setAttribute('aria-label', 'Review playhead');
    input.setAttribute('aria-valuetext', title(current()));
    const move = (f) => {
      clearTimeout(timer);
      media.seek(Math.max(0, Math.min(media.duration, f / fps)));
      input.value = frame(current());
      input.setAttribute('aria-valuetext', title(current()));
      context();
    };
    input.oninput = () => move(Number(input.value));
    body.append(
      row(
        button('−1f', () => move(frame(current()) - 1), 'frame-step'),
        input,
        button('+1f', () => move(frame(current()) + 1), 'frame-step'),
      ),
    );
  }
  function timing() {
    if (!media)
      return hint('Timing tools need a loaded recording, model animation or Portals timeline.');
    positionControls();
    const data = trackData();
    const start = () => data.start ?? 0;
    const end = () => Math.min(media.duration, data.end ?? media.duration);
    const set = (key) => {
      data[key] = current();
      range = null;
      rememberTiming();
      render();
    };
    body.append(
      row(
        button('In · ' + stamp(start()), () => set('start')),
        button('Out · ' + stamp(end()), () => set('end')),
      ),
    );
    const loop = button(
      'Loop selection',
      () => {
        range = [start(), end()];
        rememberTiming();
        sheet.close();
        media.seek(range[0]);
        media.play(true);
      },
      'r-primary',
    );
    loop.disabled = end() - start() < 1 / fps;
    body.append(
      row(
        loop,
        button('Clear range', () => {
          delete data.start;
          delete data.end;
          range = null;
          rememberTiming();
          render();
        }),
      ),
    );
    if (loop.disabled) hint('Set Out at least one frame after In.');
    head('Event marker');
    const name = el('input');
    name.placeholder = 'Label this moment';
    name.setAttribute('aria-label', 'Marker label');
    const options = [
      ['', 'Marker only'],
      ['flash', 'Light flash'],
      ['ring', 'Expanding ring'],
      ...project.assets
        .filter((a) => ['sound', 'voice'].includes(a.kind) && a.src)
        .map((a) => [a.id, 'Sound · ' + a.label]),
    ];
    const cue = select('Marker event', options, '', () => {});
    const add = button(
      'Add marker',
      () => {
        data.markers.push({
          t: current(),
          cue: cue.value,
          label: name.value.trim() || cue.selectedOptions[0].textContent,
        });
        data.markers.sort((a, b) => a.t - b.t);
        rememberTiming();
        enableCues();
        render();
      },
      'r-primary',
    );
    body.append(
      name,
      cue,
      row(
        add,
        button('Replay', () => {
          sheet.close();
          media.seek(range?.[0] ?? 0);
          lastPlaying = false;
          media.play(true);
          monitor();
        }),
      ),
    );
    hint('Events play over this preview. Copy feedback includes their times and cue IDs.');
    for (const mark of data.markers) {
      const item = el('article');
      item.append(
        el('div', mark.label, 'r-text'),
        row(
          button(stamp(mark.t), () => {
            media.seek(mark.t);
            render();
          }),
          button('Move here', () => {
            mark.t = current();
            data.markers.sort((a, b) => a.t - b.t);
            rememberTiming();
            render();
          }),
          button('Remove', () => {
            data.markers.splice(data.markers.indexOf(mark), 1);
            rememberTiming();
            render();
          }),
        ),
      );
      body.append(item);
    }
  }

  function paintTicks() {
    tickObserver?.disconnect();
    ticks?.remove();
    const ruler = media?.doc?.querySelector('.tr-ruler') || $('seek');
    const data = trackData();
    const active = new Set(data.markers.map((m) => m.cue));
    for (const id of cuePool.keys()) {
      if (!active.has(id)) cuePool.delete(id);
    }
    for (const id of active) {
      const file =
        project.assets.find((a) => a.id === id && a.kind === 'sound')?.src ??
        project.assets.find((a) => a.id === id && a.kind === 'voice')?.src;
      if (file && !cuePool.has(id)) cuePool.set(id, { src: file });
    }
    if (!data.markers.length && !range) return;
    ticks = el('div');
    ticks.id = 'reviewTicks';
    ticks.style.cssText =
      'pointer-events:none;position:absolute;z-index:3;height:12px;overflow:hidden';
    const parent = media.doc && ruler !== $('seek') ? ruler : $('transport');
    parent.append(ticks);
    const fitTicks = () => {
      const p = parent.getBoundingClientRect(),
        r = ruler.getBoundingClientRect();
      ticks.style.left = r.left - p.left + 'px';
      ticks.style.width = r.width + 'px';
      ticks.style.top = (media.doc ? 0 : r.top - p.top + 1) + 'px';
    };
    fitTicks();
    tickObserver = new ResizeObserver(fitTicks);
    tickObserver.observe(ruler);
    const x = (t) => (100 * t) / media.duration + '%';
    if (range) {
      const fill = el('i');
      fill.style.cssText =
        'position:absolute;height:3px;background:#aee0c3;left:' +
        x(range[0]) +
        ';width:' +
        x(range[1] - range[0]);
      ticks.append(fill);
    }
    for (const mark of data.markers) {
      const pin = el('i');
      pin.style.cssText =
        'position:absolute;top:3px;width:7px;height:7px;transform:translateX(-50%) rotate(45deg);background:#ffbf78;left:' +
        x(mark.t);
      ticks.append(pin);
    }
  }

  function stopAudio() {
    for (const voice of voices) voice.stop();
    voices.clear();
    referenceAudio?.pause();
    if (referenceAudio) URL.revokeObjectURL(referenceAudio.src);
    referenceAudio = null;
  }
  function fire(m) {
    if (!m.cue) return;
    const audio = project.assets.find((a) => a.id === m.cue);
    if (audio) {
      const signal = session;
      cuePool.get(m.cue)?.ready?.then((buffer) => {
        if (!buffer || signal.aborted || !media?.playing || sheet.open) return;
        const voice = contextAudio.createBufferSource();
        voice.buffer = buffer;
        voice.connect(contextAudio.destination);
        voice.onended = () => {
          voices.delete(voice);
          voice.disconnect();
        };
        voices.add(voice);
        voice.start();
      });
      return;
    }
    const node = el('div', null, 'r-fx ' + m.cue);
    $('preview').append(node);
    setTimeout(() => node.remove(), 520);
  }
  function measure() {
    sheet.close();
    samples = [];
    sampleStart = performance.now();
    average = null;
    monitoring = true;
    media.seek(range?.[0] ?? 0);
    media.play(true);
    notify('Measuring playback…');
    monitor();
  }
  function monitor() {
    cancelAnimationFrame(tickId);
    if (!media || session.aborted || capturing) return;
    const data = trackData();
    if (!monitoring && !comparison && !ghosts && !range && !data.markers.length) return;
    tickId = requestAnimationFrame((now) => {
      if (media.track !== activeTrack) return changeTrack();
      const t = current(),
        playing = media.playing;
      if (lastPlaying && !playing && voices.size) stopAudio();
      const wrapped = t < lastTime;
      if (monitoring) {
        const elapsed = now - sampleStart;
        if (elapsed > 0) samples.push(elapsed);
        sampleStart = now;
        if (samples.length >= 90 || !playing || samples.reduce((a, b) => a + b, 0) >= 3000) {
          monitoring = false;
          average = samples.length && samples.reduce((a, b) => a + b, 0) / samples.length;
          if (!sheet.open) return open('Inspect');
        }
      }
      if (playing && !sheet.open) {
        const from = !lastPlaying || wrapped ? (wrapped ? 0 : lastTime) - 0.00001 : lastTime;
        for (const m of markerHits(data.markers, from, range ? Math.min(t, range[1]) : t)) fire(m);
      }
      if (
        range &&
        !sheet.open &&
        (playing || (lastPlaying && t >= media.duration)) &&
        (t >= range[1] || t < range[0] - 0.001)
      ) {
        media.seek(range[0]);
        if (!playing) media.play(true);
        lastTime = range[0] - 0.00001;
      } else lastTime = t;
      lastPlaying = playing;
      if (comparison) paintReference();
      if (ghosts && !ghosts.busy && !playing && !sheet.open) {
        const key = [
          frame(t),
          media.eye?.viewpoint(),
          media.canvas?.width,
          media.canvas?.height,
        ].join();
        if (key !== previousPose) {
          previousPose = key;
          drawGhosts();
        }
      }
      if (ghosts) ghosts.layer.hidden = playing;
      monitor();
    });
  }

  function clearOverlay() {
    if (ghosts?.busy && media && !media.playing) media.seek(ghosts.at);
    if (comparison) media?.eye?.lock(false);
    comparison?.image.remove();
    ghosts?.layer.remove();
    comparison = ghosts = previousPose = null;
    $('reviewHUD')?.remove();
  }
  function overlay(node) {
    const target = media.doc?.querySelector('#root') || $('preview');
    node.style.cssText =
      'position:absolute;inset:0;pointer-events:none;width:100%;height:100%;z-index:1;object-fit:contain';
    target.append(node);
    return node;
  }
  function control(label) {
    const hud = el('div');
    hud.id = 'reviewHUD';
    hud.append(button(label + '  ×', clearOverlay));
    $('preview').append(hud);
    return hud;
  }
  function paintReference() {
    const { image, ref } = comparison;
    const index = Math.min(
      ref.frames.length - 1,
      Math.round(((ref.frames.length - 1) * current()) / ref.duration),
    );
    if (index !== comparison.index) {
      image.src = ref.frames[index];
      comparison.index = index;
    }
  }
  function showReference(ref) {
    clearOverlay();
    const image = overlay(el('img'));
    image.alt = '';
    image.style.maxWidth = image.style.maxHeight = 'none';
    image.style.background = 'radial-gradient(ellipse at 50% 43%,#38352f,#191816 74%)';
    comparison = { image, ref };
    const slider = el('input');
    slider.type = 'range';
    slider.value = '50';
    slider.setAttribute('aria-label', 'Reference split');
    slider.oninput = () =>
      (image.style.clipPath = 'inset(0 ' + (100 - Number(slider.value)) + '% 0 0)');
    slider.oninput();
    control('A / B').prepend(slider);
    media.eye?.restore(ref.camera);
    media.eye?.lock(true);
    paintReference();
    sheet.close();
    monitor();
  }
  async function drawGhosts() {
    const player = media,
      active = ghosts,
      at = current();
    if (active.busy) return;
    active.at = at;
    active.busy = true;
    try {
      const layers = [];
      for (const d of [-1, 1]) {
        const t = at + (d * active.offset) / fps;
        if (t < 0 || t > player.duration) continue;
        const c = await capture(player, t);
        if (active !== ghosts || player.playing) return;
        const ctx = c.getContext('2d');
        ctx.globalCompositeOperation = 'source-atop';
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = colors[d < 0 ? 0 : 1];
        ctx.fillRect(0, 0, c.width, c.height);
        c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:.31';
        layers.push(c);
      }
      active.layer.replaceChildren(...layers);
    } catch {
      clearOverlay();
      notify('Could not render adjacent poses');
    } finally {
      if (active === ghosts && player === media && !player.playing) player.seek(at);
      active.busy = false;
    }
  }
  function showGhosts(offset) {
    clearOverlay();
    ghosts = { layer: overlay(el('div')), offset };
    control('±' + offset + 'f');
    sheet.close();
    monitor();
  }

  async function compare(id) {
    if (!media) {
      if (asset.kind === 'model' && asset.frame && asset.src)
        hint('Switch to Raw mesh to compare model versions.');
      else hint('Compare works with loaded 3D tracks, Portals timelines and recorded audio.');
      return;
    }
    if (!media.audio) {
      head('Adjacent poses');
      const step = select(
        'Pose spacing',
        [1, 3, 6, 12].map((n) => [String(n), '±' + n + ' frames']),
        '3',
        () => {},
      );
      body.append(
        row(
          step,
          button(ghosts ? 'Hide poses' : 'Show poses', () => {
            if (ghosts) {
              clearOverlay();
              render();
            } else showGhosts(Number(step.value));
          }),
        ),
      );
      hint('Blue shows the previous pose. Amber shows the next. Pause anywhere to inspect.');
    } else if (asset.kind === 'voice' && $('text').value !== asset.transcript) {
      head('Script comparison');
      body.append(el('p', 'Original · ' + asset.transcript), el('p', 'Draft · ' + $('text').value));
    }
    head('Reference version');
    let ref;
    try {
      ref = await reference(refKey());
    } catch {
      if (rendering === id) hint('Reference storage is unavailable on this device.');
      return;
    }
    if (id !== rendering || !sheet.open) return;
    if (ref) {
      hint('A · ' + ref.revision.slice(0, 8) + ' · ' + new Date(ref.created).toLocaleString());
      if (media.audio) {
        referenceAudio = new Audio(URL.createObjectURL(ref.audio));
        const audition = (old) => {
          const a = old ? referenceAudio : media.audio;
          const time = referenceAudio.paused ? current() : referenceAudio.currentTime;
          referenceAudio.pause();
          media.play(false);
          a.currentTime = time >= a.duration ? 0 : time;
          if (old) a.play().catch(() => message('Cannot play reference'));
          else {
            media.seek(a.currentTime);
            media.play(true);
          }
        };
        body.append(
          row(
            button('Play A', () => audition(true)),
            button('Play B', () => audition(false)),
            button('Stop', () => {
              referenceAudio.pause();
              media.play(false);
            }),
          ),
        );
        if (ref.text) hint('A · ' + ref.text);
      } else {
        body.append(
          button(
            comparison ? 'Exit comparison' : 'Compare A / B',
            () => {
              if (comparison) {
                clearOverlay();
                render();
              } else showReference(ref);
            },
            'r-primary',
          ),
        );
      }
    }
    hint(
      media.audio
        ? 'A is saved on this device. Switch to B to hear the current take.'
        : 'A is a sampled preview saved on this device. Drag the split to compare it with live playback on the right.',
    );
    if (ref) {
      const remove = button('Remove reference', async () => {
        if (remove.textContent !== 'Confirm removal') {
          remove.textContent = 'Confirm removal';
          return;
        }
        clearOverlay();
        stopAudio();
        try {
          await reference(refKey(), null);
          if (rendering === id) render();
        } catch {
          message('Could not remove reference');
        }
      });
      body.append(remove);
    }
    const save = button(ref ? 'Replace reference' : 'Save reference', async () => {
      const key = refKey(),
        player = media,
        revision = asset.revision;
      const task = new AbortController();
      running = task;
      capturing = true;
      media.play(false);
      clearOverlay();
      stopAudio();
      body.replaceChildren(
        el('p', 'Saving reference…'),
        button('Cancel', () => task.abort()),
      );
      const progress = body.firstChild;
      try {
        const value = {
          revision,
          duration: player.duration,
          created: Date.now(),
          camera: player.eye?.viewpoint(),
        };
        if (player.audio) {
          const result = await fetch(asset.src, { signal: task.signal });
          if (!result.ok) throw Error();
          value.audio = await result.blob();
          if (asset.kind === 'voice') value.text = $('text').value;
        } else
          value.frames = await saveFrames(
            player,
            task.signal,
            (i, n) => (progress.textContent = 'Saving frame ' + (i + 1) + ' of ' + (n + 1)),
          );
        task.signal.throwIfAborted();
        await reference(key, value);
      } catch {
        if (!task.signal.aborted) notify('Reference could not be saved. Check device storage.');
      } finally {
        if (running === task) {
          running = null;
          capturing = false;
          if (sheet.open) render();
          monitor();
        }
      }
    });
    body.append(save);
  }

  // Until playback is ready, keep the address bar's mesh and timing parameters.
  return { start, attach, connect, link: () => (media ? link() : location.href) };
}

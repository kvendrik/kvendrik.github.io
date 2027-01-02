// The Tune panel: the dials a game page offers for what it is showing (piece.js).
// DialKit draws it. Studio keeps what was changed, so that Copy edits and Copy
// feedback carry the exact numbers, the file they belong to and the value before.
import { afterDraw, changes, settingsKey } from './piece.js?v=1';

const storeKey = (project) => 'studio.dialEdits.v1:' + project;
const fallback = new Map();

export function dialEdits(project) {
  if (fallback.has(project)) return fallback.get(project);
  let edits = {};
  try {
    edits = JSON.parse(localStorage.getItem(storeKey(project))) ?? {};
  } catch {}
  fallback.set(project, edits);
  return edits;
}
function keep(project, key, edit) {
  const edits = dialEdits(project);
  if (edit) edits[key] = edit;
  else delete edits[key];
  try {
    localStorage.setItem(storeKey(project), JSON.stringify(edits));
  } catch {}
}

// A small picture of the piece for DialKit's list of versions.
async function shoot(piece, win) {
  if (!piece.canvas) return null;
  return afterDraw(win, () => {
    const source = piece.canvas;
    const scale = Math.min(1, 320 / source.width);
    const c = document.createElement('canvas');
    c.width = Math.round(source.width * scale);
    c.height = Math.round(source.height * scale);
    c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
    return { src: c.toDataURL('image/webp', 0.7), width: source.width, height: source.height };
  });
}

export function createTune({ project, asset, piece, win, signal, track, changed, notify }) {
  const stage = document.getElementById('stage');
  const tools = document.getElementById('tools');
  const panel = document.createElement('section');
  panel.id = 'tune';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Tune');
  const button = document.createElement('button');
  button.className = 'mode';
  button.id = 'tuneToggle';
  button.textContent = 'Tune';
  button.setAttribute('aria-controls', 'tune');
  let mounted,
    shown,
    loading = 0;

  function unmount() {
    loading++;
    mounted?.destroy();
    mounted = undefined;
    panel.replaceChildren();
  }
  function paint() {
    button.classList.toggle('edited', !!dialEdits(project.id)[shown]);
  }
  async function mount() {
    unmount();
    const dials = piece.dials;
    shown = dials && settingsKey(project.id, dials);
    button.hidden = !dials;
    if (!dials) return;
    paint();
    // Kept changes belong to the piece even while the panel is closed.
    if (panel.hidden && !dialEdits(project.id)[shown]) return;
    const run = loading;
    const key = shown;
    let kit;
    try {
      kit = await import('./dials.js?v=1');
    } catch {
      notify('Could not load the Tune panel');
      return;
    }
    if (signal.aborted || run !== loading) return;
    const host = document.createElement('div');
    if (dials.note) {
      const note = document.createElement('p');
      note.textContent = dials.note;
      panel.append(note);
    }
    panel.append(host);
    const panelKit = await kit.mountDials(host, {
      id: key,
      title: dials.title,
      config: dials.config,
      action: (name) => piece.dials?.action?.(name),
      shoot: () => shoot(piece, win),
      change(values, flat, defaults) {
        if (signal.aborted) return;
        dials.set(values);
        const diff = changes(flat, defaults);
        keep(project.id, key, Object.keys(diff).length && {
          title: dials.title,
          file: dials.file,
          id: dials.id,
          asset: asset.id,
          track: track(),
          revision: asset.revision,
          changed: diff,
        });
        paint();
        changed();
      },
    });
    if (signal.aborted || run !== loading) panelKit.destroy();
    else mounted = panelKit;
  }
  function open(on) {
    panel.hidden = !on;
    stage.classList.toggle('tuning', on);
    button.setAttribute('aria-pressed', on);
    if (on && !mounted) mount();
  }
  button.onclick = () => open(panel.hidden);
  button.setAttribute('aria-pressed', 'false');
  tools.prepend(button);
  stage.append(panel);
  signal.addEventListener('abort', () => {
    unmount();
    panel.remove();
    button.remove();
    stage.classList.remove('tuning');
  }, { once: true });
  mount();
  return {
    // Another take can have other dials; the same ones stay as they are.
    refresh() {
      const dials = piece.dials;
      if ((dials && settingsKey(project.id, dials)) !== shown) mount();
    },
    get edits() {
      return shown && dialEdits(project.id)[shown];
    },
  };
}

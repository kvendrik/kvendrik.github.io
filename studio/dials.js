// The panel with the dials of a piece: DialKit (dialkit.dev, Josh Puckett, MIT).
// Bundled into public/studio/dials.js and loaded when Tune is first opened.
import { createDialKit, createDialRoot, DialStore } from 'dialkit/vanilla';

// DialKit photographs the page for its versions, but leaves frames out, and a game
// stands in a frame. Hand it the picture of the piece instead. Without this store
// (another DialKit version) its own photographs stay.
let picture;
const store = globalThis[Symbol.for('dialkit.v3.ThumbnailStore')];
if (store?.set) {
  const set = store.set.bind(store);
  store.set = (id, version, thumbnail) => set(id, version, { ...thumbnail, ...picture });
}

export async function mountDials(host, { id, title, config, change, action, shoot }) {
  picture = await shoot().catch(() => undefined);
  if (!document.querySelector('link[href^="/studio/dials.css"]')) {
    const sheet = document.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = '/studio/dials.css?v=1';
    document.head.prepend(sheet);
  }
  const root = createDialRoot({ target: host, mode: 'inline', theme: 'dark', productionEnabled: true });
  const dial = createDialKit(title, config, { id, persist: { key: id }, onAction: action });
  const defaults = structuredClone(DialStore.getDefaults(id));
  let timer;
  const stop = dial.subscribe((values) => {
    change(values, DialStore.getValues(id), defaults);
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const next = await shoot().catch(() => null);
      if (next) picture = next;
    }, 260);
  });
  return {
    reset: () => dial.resetValues(),
    destroy() {
      clearTimeout(timer);
      stop();
      dial.destroy();
      root.destroy();
    },
  };
}

export const fps = 60;
export const frame = (t) => Math.round(t * fps);
export const stamp = (t) => Math.round(t * 1000) + ' ms';
export const readable = (t) => 'F' + frame(t) + ' · ' + stamp(t);

export function status(record, revision) {
  if (record?.revision && record.revision !== revision) return 'Changed';
  return record?.state || 'Unreviewed';
}

export function markerHits(markers, from, to) {
  return markers.filter(({ t }) => t <= to && t > from);
}

export function linkFor(base, project, asset, point = {}) {
  const url = new URL(base);
  url.search = new URLSearchParams({ project, asset: asset.id });
  if (point.t != null) {
    url.searchParams.set('t', point.t.toFixed(5));
    url.searchParams.set('rev', point.rev ?? asset.revision);
    if (point.track) url.searchParams.set('track', point.track);
    if (point.mesh) url.searchParams.set('mesh', '1');
  }
  return url.href;
}

export function portalController(doc) {
  const timeline = doc.defaultView.__timeline;
  if (!timeline || timeline.S.status !== 'ready') return;
  const state = timeline.S;
  return {
    doc,
    get duration() {
      return state.frames / fps;
    },
    get time() {
      return state.frame / fps;
    },
    get playing() {
      return state.playing;
    },
    get track() {
      return state.clip;
    },
    play: (on) => timeline.play(on),
    seek: (time) => timeline.seek(frame(time)),
    edits: () => (timeline.count() ? timeline.text() : undefined),
    layer: () => doc.querySelector('.tr-name.tr-sel .tr-name-label')?.textContent,
    get canvas() {
      return doc.querySelector('#root canvas');
    },
    render(time, capture) {
      // The workshop virtualizes rAF. Queue on the real frame, after its render
      // and before the browser discards the WebGL drawing buffer.
      timeline.seek(frame(time), true);
      return new Promise((resolve, reject) => {
        requestAnimationFrame.call(doc.defaultView, () => {
          try {
            resolve(capture());
          } catch (e) {
            reject(e);
          }
        });
      });
    },
  };
}

// A single, replaceable reference per asset and track on this device.
// Never write review media, comments or camera positions into a public build.
export async function reference(key, value) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('studio.references', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('refs');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const read = value === undefined;
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('refs', read ? 'readonly' : 'readwrite');
      const table = tx.objectStore('refs');
      const req = read
        ? table.get(key)
        : value === null
          ? table.delete(key)
          : table.put(value, key);
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export function capture(media, time, size = 640) {
  function copy() {
    const source = media.viewer?.canvas ?? media.canvas;
    const c = document.createElement('canvas');
    const width = source.videoWidth ?? source.width,
      height = source.videoHeight ?? source.height;
    const scale = Math.min(1, size / Math.max(width, height));
    c.width = Math.max(1, Math.round(width * scale));
    c.height = Math.max(1, Math.round(height * scale));
    c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
    return c;
  }
  if (media.render) return media.render(time, copy);
  media.seek(time);
  return Promise.resolve(copy());
}

export async function saveFrames(media, signal, progress) {
  const start = media.time;
  const count = Math.min(60, Math.max(2, Math.ceil(media.duration * 12)));
  const frames = [];
  try {
    for (let i = 0; i <= count; i++) {
      signal.throwIfAborted();
      const c = await capture(media, (media.duration * i) / count, 512);
      frames.push(c.toDataURL('image/webp', 0.79));
      progress(i, count);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  } finally {
    if (media.viewer?.canvas.isConnected || media.doc?.defaultView || media.render) media.seek(start);
  }
  return frames;
}

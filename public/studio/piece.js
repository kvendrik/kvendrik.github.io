// A page of any game can stand in the preview and let Studio do the work. It says
// what it has in window.studio and sends a 'studio' event when it is ready, or when
// something in it changes by itself. Studio then shows the play bar, the list of
// takes, the Tune panel, notes and Compare. The whole contract is in llms.txt.
export function connectPiece(win, signal, found) {
  let known;
  function look() {
    if (signal.aborted || !win.studio) return;
    const first = win.studio !== known;
    known = win.studio;
    found(known, first);
  }
  win.addEventListener('studio', look, { signal });
  look();
}

// The page owns the clock, like a recording does. Give it the same face as an
// audio element, so that one transport plays recordings, films and games.
export function clockOf(piece) {
  return {
    get duration() {
      return piece.duration || 0;
    },
    get currentTime() {
      return piece.time || 0;
    },
    set currentTime(t) {
      piece.seek?.(t);
    },
    set playbackRate(x) {
      piece.rate?.(x);
    },
    get ended() {
      return !piece.playing && piece.time >= piece.duration - 0.001;
    },
    play: async () => piece.play(true),
    pause: () => piece.play(false),
  };
}

// Read a canvas in the frame it was drawn in. The page draws in its own animation
// frame, so a callback queued behind it sees the picture before it is discarded.
export function afterDraw(win, read) {
  return new Promise((resolve, reject) => {
    win.requestAnimationFrame(() => {
      try {
        resolve(read());
      } catch (error) {
        reject(error);
      }
    });
  });
}

// Only what differs from the game's own values, each with the value it had.
export function changes(values, defaults) {
  const out = {};
  for (const [path, to] of Object.entries(values)) {
    const from = defaults[path];
    if (from === undefined || JSON.stringify(from) === JSON.stringify(to)) continue;
    out[path] = { from, to };
  }
  return out;
}

export const settingsKey = (project, dials) =>
  'studio.dials.v1:' + JSON.stringify([project, dials.file ?? '', dials.id ?? dials.title]);

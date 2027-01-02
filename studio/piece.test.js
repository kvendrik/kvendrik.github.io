import { test, expect } from 'bun:test';
import { changes, clockOf, connectPiece, settingsKey } from '../public/studio/piece.js';

test('copied settings hold only what changed, with the value it had', () => {
  const game = { speed: 1, lean: 0, 'arms.swing': 1, color: '#fff' };
  expect(changes({ ...game }, game)).toEqual({});
  expect(changes({ ...game, lean: 9, 'arms.swing': 1.2, unknown: 3 }, game)).toEqual({
    lean: { from: 0, to: 9 },
    'arms.swing': { from: 1, to: 1.2 },
  });
  expect(changes({ range: [0, 2] }, { range: [0, 2] })).toEqual({});
});

test('takes that share a file and id share their settings, games never do', () => {
  const limp = { title: 'Limp', id: 'limp', file: 'vault/walk.js' };
  expect(settingsKey('vault', limp)).toBe(settingsKey('vault', { ...limp, title: 'Limp slowly' }));
  expect(settingsKey('vault', limp)).not.toBe(settingsKey('other', limp));
  expect(settingsKey('vault', limp)).not.toBe(settingsKey('vault', { ...limp, id: 'walk' }));
});

test('a page that is ready late, or replaces itself, is picked up once', () => {
  const win = new EventTarget();
  const stop = new AbortController();
  const calls = [];
  connectPiece(win, stop.signal, (piece, first) => calls.push([piece.n, first]));
  expect(calls).toEqual([]);
  win.studio = { n: 1 };
  win.dispatchEvent(new Event('studio'));
  win.dispatchEvent(new Event('studio'));
  win.studio = { n: 2 };
  win.dispatchEvent(new Event('studio'));
  stop.abort();
  win.dispatchEvent(new Event('studio'));
  expect(calls).toEqual([[1, true], [1, false], [2, true]]);
});

test('the clock of a page reads and drives like a recording', async () => {
  const piece = {
    duration: 2, time: 0, playing: false,
    play(on) { this.playing = on; },
    seek(t) { this.time = t; },
  };
  const clock = clockOf(piece);
  await clock.play();
  expect(piece.playing).toBe(true);
  expect(clock.ended).toBe(false);
  clock.currentTime = 2;
  expect(clock.ended).toBe(false);
  clock.pause();
  expect([clock.currentTime, clock.duration, clock.ended]).toEqual([2, 2, true]);
  clock.playbackRate = 0.5;
});

import { test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { frame, markerHits, status, linkFor } from '../public/studio/review-data.js';
import { indexProject, levelUses } from './revisions.js';

test('a saved review applies only to its asset revision', () => {
  const item = {
    id: 'voice:greeting',
    kind: 'voice',
    src: '/portals/assets/sounds/knife/edge-ring.mp3',
    transcript: 'Hi',
  };
  const revision = (line) => {
    const a = { ...item, transcript: line };
    indexProject({ id: 'fixture', assets: [a] });
    return a.revision;
  };
  const reviewed = { revision: revision('Hi'), state: 'Approved' };
  expect(status(reviewed, revision('Hi'))).toBe('Approved');
  expect(status(reviewed, revision('Hello'))).toBe('Changed');
  expect(status(undefined, revision('Hi'))).toBe('Unreviewed');
});

test('frame links round trip at 60 fps without disclosing the note', () => {
  for (const n of [0, 1, 24, 319, 6001]) {
    const asset = { id: 'clip:cast', revision: 'abc123' };
    const url = new URL(
      linkFor('https://kvendrik.com/studio/?asset=stale', 'portals', asset, {
        t: n / 60,
        track: 'cast',
        text: 'private',
      }),
    );
    expect(frame(Number(url.searchParams.get('t')))).toBe(n);
    expect(url.searchParams.get('rev')).toBe('abc123');
    expect(url.searchParams.get('asset')).toBe(asset.id);
    expect(url.href).not.toContain('private');
  }
});

test('skipping frames fires every crossed marker once and skips backward seeks', () => {
  const markers = [0, 0.15, 0.17, 0.4].map((t) => ({ t }));
  expect(markerHits(markers, -0.001, 0)).toEqual([markers[0]]);
  expect(markerHits(markers, 0, 0.2)).toEqual(markers.slice(1, 3));
  expect(markerHits(markers, 0.2, 0.4)).toEqual([markers[3]]);
  expect(markerHits(markers, 0.4, 0.4)).toEqual([]);
  expect(markerHits(markers, 0.4, 0)).toEqual([]);
});

test('the Cistern reports real placements, clip, voice trigger and set references', () => {
  const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
  const assets = [
    {
      id: 'model:vase',
      kind: 'model',
      src: '/portals/assets/cistern/antique_ceramic_vase_01.gltf.json',
    },
    { id: 'clip:intro' },
    { id: 'voice:weird' },
    { id: 'sound:cistern-drips/drip-01', set: 'sound:cistern-drips' },
  ];
  levelUses(
    json('portals/levels/cistern.level.json'),
    assets,
    json('portals/data/voice.json').data.lines,
  );
  for (const a of assets) expect(a.levels[0].id).toBe('cistern');
  expect(assets[0].levels[0].places).toContain('jar-1');
  expect(assets[1].levels[0].places).toContain('Opening');
});

test('the reverse index covers both model action cues and related assets', () => {
  const src = '/portals/assets/sounds/knife/edge-ring.mp3';
  const sound = { id: 'sound:take', set: 'sound:knife', src };
  indexProject({
    id: 'fixture',
    assets: [
      sound,
      { id: 'clip:pickup', related: ['sound:knife'] },
      { id: 'model:blade', actions: [{ sound: 'sound:take' }] },
    ],
  });
  expect(sound.usedBy).toEqual(['clip:pickup', 'model:blade']);
  expect(sound.bytes).toBeGreaterThan(0);
});

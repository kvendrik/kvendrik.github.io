import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import portals from './portals.js';
import registry from '../portals/assets/registry.json';
import voice from '../portals/data/voice.json';

test('every shipped model, recording and timeline clip has a review target', () => {
  const urls = new Set(portals.assets.map((a) => a.src));
  const ids = new Set(portals.assets.map((a) => a.id));
  expect(ids.size).toBe(portals.assets.length);
  for (const entry of registry.entries) {
    if (entry.shipped === false || !['model', 'sound', 'voice', 'clip'].includes(entry.kind))
      continue;
    if (entry.kind !== 'sound') expect(ids.has(entry.id)).toBe(true);
    for (const file of entry.files) {
      expect(urls.has('/portals/assets/' + file.replace(/^assets\//, ''))).toBe(true);
    }
  }
  for (const asset of portals.assets) {
    if (asset.frame)
      expect(existsSync('public' + asset.frame.split('?')[0] + 'index.html')).toBe(true);
  }
});

test('each voice recording carries the caption from the dialogue table', () => {
  for (const line of Object.values(voice.data.lines)) {
    expect(portals.assets.find((a) => a.id === line.file)?.transcript).toBe(line.transcript);
  }
});

test('all catalog media and thumbnails are present in the published game', () => {
  for (const asset of portals.assets) {
    for (const url of [asset.src, asset.thumb]) {
      if (url) expect(existsSync('public' + url), url).toBe(true);
    }
  }
});

test('each clip opens its own workshop timeline and the intro uses the cistern', () => {
  for (const asset of portals.assets.filter((a) => a.kind === 'clip')) {
    const url = new URL(asset.frame, 'https://kvendrik.com');
    expect(url.pathname).toBe('/portals/workshop/animations/');
    expect(url.searchParams.get('clip')).toBe(asset.id.slice('clip:'.length));
    if (asset.id === 'clip:intro') expect(url.searchParams.get('room')).toBe('cistern');
  }
});

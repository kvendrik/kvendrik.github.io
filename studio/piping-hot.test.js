import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import pipingHot from './piping-hot.js';

test('Piping Hot uses the published game and exposes every original sound effect once', () => {
  const source = readFileSync('public/piping-hot/sound.js', 'utf8');
  const effects = [...source.matchAll(/^    (\w+): \(\) =>/gm)].map((m) => m[1]);
  expect(effects.length).toBeGreaterThan(0);
  const previews = pipingHot.assets.filter((a) => a.kind === 'sound');
  expect(previews.map((a) => a.id).sort()).toEqual(effects.map((id) => 'sound:' + id).sort());
  for (const a of previews) expect(a.frame).toBe('/piping-hot/effect.html?fx=' + a.id.slice(6));
  expect(pipingHot.assets.find((a) => a.id === pipingHot.initial).frame).toBe('/piping-hot/');
});

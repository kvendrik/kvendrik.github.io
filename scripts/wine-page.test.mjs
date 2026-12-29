import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, cpSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { readTastings } from './wine-journal.mjs';

const bottle = { date: '2026-01-03', winery: 'Gut Oggau', wine: 'Theodora', vintage: '2021' };

test('only allow journal fields, real dates and explicit star ratings', () => {
  for (const change of [{ date: '2026-02-29' }, { rating: 0 }, { rating: 5.1 }, { rating: '4' },
    { rating: 3.14 }, { wine: '' }, { privateNotes: 'private' }, { vintage: '???' }]) {
    assert.throws(() => readTastings(JSON.stringify([{ ...bottle, ...change }])));
  }
});

test('render published tastings without modifying the original export', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'wine-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const name of ['scripts/wine-template.html', 'public/wine/ratings.csv', 'public/wine/producers.md',
    'public/wine/wishlist-and-cellar.csv', 'public/wine/llms.txt']) cpSync(name, join(cwd, name));
  function render(rows) {
    writeFileSync(join(cwd, 'public/wine/tastings.json'), JSON.stringify(rows));
    execFileSync(process.execPath, [join(process.cwd(), 'scripts/wine-page.mjs')], { cwd, env: { ...process.env, WINE_RATINGS: '' } });
    return readFileSync(join(cwd, 'public/wine/index.html'), 'utf8');
  }
  const empty = render([]);
  assert.doesNotMatch(empty, /id="h-journal"|__FAME__|__JOURNAL__/);
  assert.match(empty, /id="fame"><li><span><b>Pierre Naigeon/);
  const html = render([{ ...bottle, notes: 'Bright & <script>bad()</script>' },
    { ...bottle, winery: 'Hubert Lamy', wine: 'Clos <A>', rating: 5, date: '2026-01-04' }]);
  assert.ok(html.indexOf('2026-01-04') < html.indexOf('2026-01-03'));
  assert.match(html, /Bright &amp; &lt;script&gt;/);
  assert.doesNotMatch(html, /<script>bad|<A>|NaN|undefined/);
  assert.match(html, /id="fame"><li><span><b>Hubert Lamy/);
  assert.match(html, /<s><b>Gut Oggau<\/b><small>Theodora 2021<\/small><\/s>.*?class="score">Tried/);
  assert.match(html, /<s><b>Hubert Lamy<\/b><\/s>.*?class="score">5\.0/);
  for (const vintage of ['2022', 'NV', undefined]) {
    const otherYear = render([{ ...bottle, vintage, rating: 4.7 }]);
    assert.match(otherYear, /<li class=""><span class="nm"><b>Gut Oggau<\/b><small>Theodora 2021<\/small>/);
  }
  const anyYear = render([{ ...bottle, winery: 'Vie di Romans', wine: 'Chardonnay', rating: 4.1 }]);
  assert.match(anyYear, /<s><b>Vie di Romans<\/b><small>Chardonnay<\/small><\/s><\/span><span class="rt"><span class="score">4\.1/);
  const repeat = render([ { ...bottle, rating: 5 }, { ...bottle, rating: 3, date: '2026-01-05' } ]);
  assert.doesNotMatch(repeat.match(/id="fame".*?<\/ol>/)[0], /Gut Oggau/);
  assert.equal(readFileSync(join(cwd, 'public/wine/ratings.csv'), 'utf8'), readFileSync('public/wine/ratings.csv', 'utf8'));
});

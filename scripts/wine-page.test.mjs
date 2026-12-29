import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, cpSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { readTastings } from './wine-journal.mjs';

import { consolidate, summarize, fixed, signed } from './wine-stats.mjs';

const bottle = { date: '2026-01-03', winery: 'Gut Oggau', wine: 'Theodora', vintage: '2021' };

test('only allow journal fields, real dates and explicit star ratings', () => {
  for (const change of [{ date: '2026-02-29' }, { rating: 0 }, { rating: 5.1 }, { rating: '4' },
    { rating: 3.14 }, { wine: '' }, { privateNotes: 'private' }, { vivino_avg: 6 }, { vivino_avg: '4.3' }, { grapes: ['Pinot Noir'] }, { vintage: '???' }]) {
    assert.throws(() => readTastings(JSON.stringify([{ ...bottle, ...change }])));
  }
});

test('render published tastings without modifying the original export', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'wine-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const name of ['scripts/wine-template.html', 'public/wine/ratings.csv', 'public/wine/producers.md',
    'public/wine/wishlist-and-cellar.csv', 'public/wine/llms.txt', 'public/wine/taste-profile.md']) cpSync(name, join(cwd, name));
  const profile = () => readFileSync(join(cwd, 'public/wine/taste-profile.md'), 'utf8');
  const summary = html => Array.from(html.matchAll(/<dd>([^<]+)<\/dd>/g), m => Number(m[1]));
  function render(rows) {
    writeFileSync(join(cwd, 'public/wine/tastings.json'), JSON.stringify(rows));
    execFileSync(process.execPath, [join(process.cwd(), 'scripts/wine-page.mjs')], { cwd, env: { ...process.env, WINE_RATINGS: '' } });
    return readFileSync(join(cwd, 'public/wine/index.html'), 'utf8');
  }
  const empty = render([]);
  assert.doesNotMatch(empty, /__FAME__|__JOURNAL__/);
  const journal = html => html.match(/<section class="journal"[\s\S]*?<\/section>/)[0];
  const archive = html => journal(html).split('id="vivino">')[1];
  assert.match(journal(empty), /id="h-journal"/);
  assert.doesNotMatch(journal(empty), /<time/);
  assert.match(archive(empty), /My Vivino ratings · 85/);
  assert.equal(archive(empty).match(/<li>/g).length, 85);
  assert.match(archive(empty), /<b>Pierre Naigeon<\/b><small>Bourgogne Hautes-Côtes de Nuits 2020<\/small><\/div><span class="score">4\.8/);
  assert.match(archive(empty), /<b>Lowel Pinot Noir<\/b><\/div><span class="score">3\.8/);
  assert.match(archive(empty), /<summary class="mono">82 more ratings/);
  assert.match(empty, /id="fame"><li><span><b>Pierre Naigeon/);
  const [total, rated, average, left] = summary(empty);
  const revisited = render([{ date: '2026-01-03', winery: 'Pierre Naigeon',
    wine: 'Bourgogne Hautes-Côtes de Nuits', vintage: '2020', rating: 3.2 }]);
  assert.deepEqual(summary(revisited).slice(0, 2), [total, rated]);
  assert.equal(archive(revisited), archive(empty));
  assert.match(journal(revisited), /<time .*?Pierre Naigeon.*?class="score">3\.2/);
  assert.match(empty, /href="\/wine\/SKILL.md"/);
  const alt = html => html.match(/property="og:image:alt" content="([^"]+)"/)[1];
  assert.match(alt(empty), /Negroamaro \(Puglia\) \+0\.20 vs\. Vivino/);
  const updated = render([{ ...bottle, winery: 'Example Estate', wine: 'Red', grapes: 'Negroamaro',
    region: 'Puglia', rating: 1, vivino_avg: 4.2 }]);
  assert.match(alt(updated), /Negroamaro \(Puglia\) −0\.65 vs\. Vivino/);
  assert.ok(profile().includes('−0.65'));
  const addedWish = 'wishlist,Example Estate,New Wine,2025,,,\n';
  const csv = join(cwd, 'public/wine/wishlist-and-cellar.csv');
  const original = readFileSync(csv, 'utf8');
  writeFileSync(csv, original.trimEnd() + '\n' + addedWish);
  assert.deepEqual(summary(render([])), [total, rated, average, left + 1]);
  writeFileSync(csv, original);
  assert.deepEqual(summary(render([bottle])), [total + 1, rated, average, left - 1]);
  assert.ok(profile().includes((total + 1) + ' distinct wines tried, ' + rated + ' rated'));
  const html = render([{ ...bottle, notes: 'Bright & <script>bad()</script>' },
    { ...bottle, winery: 'Hubert Lamy', wine: 'Clos <A>', rating: 5, date: '2026-01-04' }]);
  assert.deepEqual(summary(html).slice(0, 2), [total + 2, rated + 1]);
  assert.equal(journal(html).match(/<li>/g).length, 87);
  assert.equal(archive(html), archive(empty));
  assert.ok(profile().includes('Personal average ' + summary(html)[2].toFixed(2)));
  assert.match(profile(), /5.0 — Hubert Lamy Clos &lt;A&gt;/);
  const built = profile();
  render([{ ...bottle, notes: 'Bright & <script>bad()</script>' },
    { ...bottle, winery: 'Hubert Lamy', wine: 'Clos <A>', rating: 5, date: '2026-01-04' }]);
  assert.equal(profile(), built);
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

test('merge reratings without counting the same vintage twice or losing known facts', () => {
  const prior = [{ ...bottle, my_rating: '3.2', vivino_avg: '4.1', grapes: 'Pinot Noir', region: 'Burgundy' }];
  const visits = readTastings(JSON.stringify([
    { ...bottle, rating: 4.7, winery: 'Gut-Oggaú' },
    { ...bottle, rating: 2, date: '2025-01-01' },
    { ...bottle, notes: 'Fresh', date: '2026-03-03' },
    { ...bottle, vintage: '2022' },
    { ...bottle, wine: 'Another', rating: 3.1, region: 'Bourgogne', grapes: 'Pinot Noir' }
  ]));
  const stats = summarize(consolidate(prior, visits));
  assert.equal(stats.total, 3);
  assert.equal(stats.ranked.length, 2);
  assert.equal(fixed(stats.average), '3.90');
  assert.equal(stats.paired.count, 1);
  assert.equal(signed(stats.paired.diff), '+0.60');
  assert.equal(stats.styles[0].count, 2);
  assert.equal(stats.chart.length, 0);
});

test('groups compare only matched bottles and count blends once in the totals', () => {
  const base = { ...bottle, region: 'Puglia', grapes: 'Negroamaro; Primitivo' };
  const rows = consolidate([], [
    { ...base, rating: 4.2, vivino_avg: 4.1 },
    { ...base, wine: 'Red', rating: 4.4, vivino_avg: 4.2 },
    { ...base, wine: 'White', rating: 1 },
    { ...base, wine: 'Unrated', vivino_avg: 4.9 }
  ]);
  const stats = summarize(rows);
  assert.equal(stats.total, 4);
  assert.equal(stats.plotted, 2);
  assert.equal(stats.chart.length, 2);
  assert.equal(stats.styles[0].count, 3);
  assert.equal(stats.chart[0].count, 2);
  assert.equal(signed(stats.chart[0].diff), '+0.15');
  assert.equal(fixed(stats.chart[0].mine), '4.30');
  assert.equal(fixed(stats.chart[0].crowd), '4.15');
});

test('public instructions link to the update helpers', () => {
  const skill = readFileSync('public/wine/SKILL.md', 'utf8');
  assert.match(readFileSync('public/wine/llms.txt', 'utf8'), /wine\/SKILL\.md/);
  for (const script of ['tasting.py', 'wishlist.py']) {
    assert.ok(skill.includes('https://kvendrik.com/wine/scripts/' + script));
    assert.ok(readFileSync('public/wine/scripts/' + script, 'utf8').includes('__main__'));
  }
});

test('round crowd comparisons only after averaging', () => {
  const { paired } = summarize([{ score: 4, vivino_avg: 4.144 }, { score: 4, vivino_avg: 4.145 }]);
  assert.equal(fixed(paired.crowd), '4.14');
  assert.equal(signed(paired.diff), '−0.14');
  assert.equal(fixed(4.125), '4.13');
});

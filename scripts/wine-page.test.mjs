import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, cpSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { readTastings, readPreferences } from './wine-journal.mjs';

import { lastTried, bottleStyle } from './wine-entries.mjs';
import { consolidate, summarize, fixed, signed } from './wine-stats.mjs';

const bottle = { date: '2026-01-03', winery: 'Gut Oggau', wine: 'Theodora', vintage: '2021' };

test('only allow journal fields, real dates and explicit star ratings', () => {
  for (const change of [{ date: '2026-02-29' }, { rating: 0 }, { rating: 5.1 }, { rating: '4' },
    { rating: 3.14 }, { wine: '' }, { privateNotes: 'private' }, { vivino_avg: 6 }, { vivino_avg: '4.3' }, { grapes: ['Pinot Noir'] }, { vintage: '???' }]) {
    assert.throws(() => readTastings(JSON.stringify([{ ...bottle, ...change }])));
  }
});

test('Last tried follows the most recent scored visit, including follow-ups and same-day ties', () => {
  function feature(rows) {
    const visits = readTastings(JSON.stringify(rows));
    return lastTried(visits, consolidate([], visits), []);
  }
  const first = { ...bottle, rating:4.7, notes:'First visit' };
  const second = { ...bottle, wine:'Hill Red', rating:3.2, notes:'Next & <last>' };
  const backfill = { ...bottle, date:'2026-01-02', rating:5, notes:'Older wine' };
  const latest = { ...bottle, date:'2026-01-04', notes:'New note' };
  assert.equal(feature([latest]), '');
  const lines = [first, second, latest, backfill];
  const html = feature(lines);
  assert.match(html, /data-wine="Hill Red"/);
  assert.match(html, /datetime="2026-01-03"/);
  assert.match(html, /My rating 3.2 out of 5/);
  assert.match(html, /Next &amp; &lt;last&gt;/);
  assert.doesNotMatch(html, /First visit|Older wine|New note/);
  assert.match(html, /href="#wine-gutoggau-hillred-2021"/);
  latest.rating = 3.8;
  const changed = feature(lines);
  assert.match(changed, /data-wine="Theodora"/);
  assert.match(changed, /My rating 3.8 out of 5/);
  assert.match(changed, /New note/);
  assert.doesNotMatch(changed, /First visit|Next &amp;/);
});

test('bottle styles support per-wine and vintage-specific artwork and safe defaults', () => {
  const identity = { winery:'Gut Oggau', wine:'Theodora' };
  const generic = { ...identity, shape:'flute', glass:'clear', front:'labels/other-year.jpg' };
  const style = { shape:'bordeaux', glass:'amber', paper:'#f0f0f0', ink:'#323456',
    foil:'#741331', front:'labels/hill-2021.webp', back:'labels/hill-back.jpg' };
  const presets = [generic, { ...bottle, ...style }];
  assert.deepEqual(bottleStyle(bottle,presets), { ...style, label:'artwork' });
  assert.deepEqual(bottleStyle({ ...bottle, vintage:'2022' },presets),
    { shape:'flute', glass:'clear', label:'pending' });
  assert.deepEqual(bottleStyle({ ...bottle, type:'Red Wine' },[]),
    { shape:'burgundy', glass:'forest', label:'pending' });
  assert.deepEqual(bottleStyle(bottle,[{ ...bottle, shape:'other', front:'https://example.org/a.jpg',
    back:'labels/../test.png', ink:'red', foil:'#bad', label:'unknown' }]),
    { shape:'burgundy', glass:'olive', label:'pending' });
  assert.equal(bottleStyle(bottle,[{ ...bottle, label:'pearl' }]).label, 'pending');
  const malformed = bottleStyle(bottle,[{ ...bottle,...style, frontWidth:-2, frontHeight:'800' }]);
  assert.equal(malformed.frontWidth, undefined);
  assert.equal(malformed.frontHeight, undefined);
});

test('Last tried uses the exact front on both renderers, including a repeat tasting', () => {
  const presets = JSON.parse(readFileSync('public/wine/bottles.json','utf8'));
  const pearl = { winery:'Rosalie Curtin', wine:'Daughter of Pearl', vintage:'2023' };
  assert.equal(bottleStyle(pearl,presets).label, 'pearl');
  const wine = { winery:'Domaine Jaeger-Defaix', wine:'Rully Premier Cru Rabourcé', vintage:'2024' };
  const rows = readTastings(JSON.stringify([
    {...wine, date:'2026-12-29',rating:4.3}, {...wine, date:'2026-12-30',rating:4.1}
  ]));
  const actual = bottleStyle(wine,presets);
  assert.equal(actual.label,'artwork');
  assert.equal(actual.front, 'labels/jaeger-defaix-rabource-2024.webp');
  const file = readFileSync('public/wine/'+actual.front);
  assert.equal(file.toString('ascii',8,12), 'WEBP');
  const html = lastTried(rows,consolidate([],rows),presets);
  assert.ok(html.includes('data-front="'+actual.front+'"'));
  assert.ok(html.includes('<image href="/wine/'+actual.front+'"'));
  assert.match(html,/data-front-width="65" data-front-height="59"/);
  assert.match(html,/My rating 4.1 out of 5/);
  for (const vintage of ['2025',undefined,'NV']) {
    assert.equal(bottleStyle({...wine,vintage},presets).label,'pending');
  }
});

test('render published tastings without modifying the original export', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'wine-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const name of ['scripts/wine-template.html', 'public/wine/ratings.csv', 'public/wine/producers.md',
    'public/wine/wishlist-and-cellar.csv', 'public/wine/og.jpg', 'public/wine/wine.mp4',
    'public/wine/journal.js', 'public/wine/bottle.js', 'public/wine/bottles.json', 'public/wine/SKILL.md',
    'public/wine/scripts/tasting.py', 'public/wine/scripts/wishlist.py', 'public/wine/taste-profile.md']) cpSync(name, join(cwd, name));
  const prefsPath = join(cwd,'public/wine/preferences.json');
  const prefs = {intro:'Hello', likes:'Red', less:'White', curious:'Pink', favourites:[], wishlistNotes:[]};
  writeFileSync(prefsPath, JSON.stringify(prefs));
  const profile = () => readFileSync(join(cwd, 'public/wine/taste-profile.md'), 'utf8');
  const summary = html => {
    const header = html.split('</dl>')[0];
    const stats = [...header.matchAll(/<dt class="mono">([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)];
    assert.deepEqual(stats.map(m => m[1]), ['Tried','Average','To try']);
    const [tried, average, left] = stats.map(m => Number(m[2]));
    const scored = html.match(/id="h-ratings">My ratings <sup>(\d+)<\/sup>/)[1];
    return [tried, Number(scored), average, left];
  };
  function render(rows) {
    writeFileSync(join(cwd, 'public/wine/tastings.json'), JSON.stringify(rows));
    execFileSync(process.execPath, [join(process.cwd(), 'scripts/wine-page.mjs')], { cwd, stdio:'pipe', env: { ...process.env, WINE_RATINGS: '' } });
    return readFileSync(join(cwd, 'public/wine/index.html'), 'utf8');
  }
  const empty = render([]);
  assert.doesNotMatch(empty, /__[A-Z_]+__|id="h-last"/);
  // The original Vivino ranking also gets viewers without a dated Last tried.
  assert.match(empty, /src="\/wine\/bottle\.js\?v=[0-9a-f]{12}"/);
  assert.equal(empty.match(/class="wine-model"/g).length,5);
  // The fixture omits artwork until it is copied in. A dangling preset must
  // still publish the tasting, never a made-up label or broken image.
  const rully = [{...bottle, winery:'Domaine Jaeger-Defaix', wine:'Rully Premier Cru Rabourcé', vintage:'2024', rating:4.3}];
  const pending = render(rully);
  assert.match(pending,/data-label="pending"/);
  assert.match(pending,/role="status">Front label pending/);
  assert.doesNotMatch(pending,/data-front=|<image href="\/wine\/labels\//);
  assert.match(pending,/My rating 4.3 out of 5/);
  cpSync('public/wine/labels',join(cwd,'public/wine/labels'),{recursive:true});
  const matched = render(rully);
  assert.match(matched,/data-label="artwork"/);
  assert.match(matched,/data-front="labels\/jaeger-defaix-rabource-2024.webp\?v=[0-9a-f]{12}"/);
  assert.deepEqual(summary(pending),summary(matched));
  const shelf = page => page.match(/<ol [^>]+id="fame">[\s\S]*?<\/ol>/)[0];
  const cards = shelf(matched).match(/<li>[\s\S]*?<\/li>/g);
  assert.equal(cards.length,5);
  const labels = new Set();
  for (const card of cards) {
    assert.match(card,/data-label="artwork"/);
    labels.add(card.match(/data-front="(labels\/[^"]+\.webp)\?v=[0-9a-f]{12}"/)[1]);
    const target = card.match(/href="#(wine-[^"]+)"/)[1];
    assert.ok(matched.includes('id="'+target+'"'));
    assert.match(card,/aria-haspopup="dialog"/);
    assert.match(card,/<dialog class="bottle-dialog"/);
  }
  assert.equal(labels.size,5);
  assert.doesNotMatch(cards[3],/data-vintage=/);
  assert.match(cards[3],/data-wine="Viña Gravonia"/);
  assert.equal(matched.match(/src="\/wine\/bottle\.js/g).length,1);
  render([]);
  const journal = html => html.match(/<section class="journal"[\s\S]*?<\/section>/)[0];
  const wishSection = html => html.match(/<section aria-labelledby="h-try">[\s\S]*?<\/section>/)[0];
  const archive = html => Array.from(journal(html).matchAll(/<li class="bottle".*?data-name="([^"]+)"[\s\S]*?<\/li>/g),
    ([row, title]) => [title, row.match(/My Vivino rating<\/span><span class="score">([^<]+)/)?.[1]]).filter(r => r[1]).sort();
  assert.match(journal(empty), /id="h-journal"/);
  assert.doesNotMatch(journal(empty), /<time/);
  assert.deepEqual(archive(empty).length, 85);
  assert.ok(archive(empty).some(([t,n]) => t === 'Pierre Naigeon Bourgogne Hautes-Côtes de Nuits 2020' && n === '4.8'));
  assert.ok(archive(empty).some(([t,n]) => t === 'Lowel Pinot Noir' && n === '3.8'));
  assert.match(shelf(empty), /id="fame"><li>[\s\S]*?<b>Pierre Naigeon/);
  assert.match(empty, /href="\?country=Italy#h-journal"><span>Italy<\/span>\s*<svg[^>]*>.*?<\/svg><b>28<\/b>/);
  assert.doesNotMatch(empty, /<nav|Recently tried|>All wines|Already tried|id="tried"|Pablo’s producers/);
  assert.ok(empty.indexOf('id="h-stats"') < empty.indexOf('id="h-journal"'));
  assert.equal(journal(empty).match(/<ul\b/g).length, 1);
  assert.equal(wishSection(empty).match(/<ul\b/g).length, 1);
  assert.doesNotMatch(empty, /<span>it<\/span>/);
  const [total, rated, average, left] = summary(empty);
  assert.equal(wishSection(empty).match(/class="wish"/g).length, left);
  assert.equal(wishSection(empty).match(/>from Pablo</g).length, 52);
  function checkCharts(page) {
    const [tried, scored] = summary(page);
    const flight = page.match(/<ul class="flight"[\s\S]*?<\/ul>/)[0];
    const dots = page.match(/<ul class="distribution"[\s\S]*?<\/ul>/)[0];
    assert.equal([...flight.matchAll(/<b>(\d+)<\/b>/g)].reduce((n,m) => n + Number(m[1]), 0), tried);
    assert.ok(page.includes('id="type-readout" role="status"'));
    assert.ok(page.includes('id="view-wines" hidden'));
    assert.doesNotMatch(page, /Slide across the glasses/);
    const entries = [...journal(page).matchAll(/data-type="([^"]*)" .*?data-rating="([^"]*)"/g)];
    for (const [,type,detail] of flight.matchAll(/href="\?type=([^"]+)#h-journal" data-detail="([^"]+)"/g)) {
      const wines = entries.filter(([,label]) => label === decodeURIComponent(type));
      const ratings = wines.filter(([, ,rating]) => rating).map(([, ,rating]) => Number(rating));
      const mean = ratings.length ? fixed(ratings.reduce((a,b) => a+b, 0) / ratings.length) + ' average' : 'Unrated';
      assert.equal(detail, Math.round(100 * wines.length / tried) + '% of total · ' + mean);
    }
    assert.equal(page.match(/href="#mini-bottle"/g).length, tried);
    assert.equal(dots.match(/<circle /g).length, scored);
    const rows = [...journal(page).matchAll(/<li class="bottle".*?data-groups="([^"]*)" .*?data-rating="([^"]*)"/g)];
    assert.equal(rows.length,tried);
    for (const [,min,max,n] of dots.matchAll(/href="\?rating=([\d.]+)-([\d.]+)#h-journal".*?<b>(\d+)<\/b>/g)) {
      assert.equal(rows.filter(([, ,score]) => score && +score >= +min && +score <= +max).length, +n);
    }
    for (const [,id,n] of page.matchAll(/href="\?group=(paired-[^"]+)#h-journal">See (\d+) wines/g)) {
      assert.equal(rows.filter(([,groups]) => groups.split(' ').includes(id)).length, +n, id);
    }
  }
  assert.ok(empty.includes('href="?group=style-pinotnoir-burgundy#h-journal"'));
  assert.ok(empty.includes('href="?group=paired-pinotnoir-elsewhere#h-journal"'));
  checkCharts(empty);
  const revisited = render([{ date: '2026-01-03', winery: 'Pierre Naigeon',
    wine: 'Bourgogne Hautes-Côtes de Nuits', vintage: '2020', rating: 3.2 }]);
  assert.deepEqual(summary(revisited).slice(0, 2), [total, rated]);
  checkCharts(revisited);
  assert.deepEqual(archive(revisited), archive(empty));
  assert.match(journal(revisited), /<time .*?Pierre Naigeon.*?class="score">3\.2/);
  for (const agent of ['pick-wine','log-wine']) assert.ok(empty.includes('/wine/skills/' + agent + '/SKILL.md'));
  for (const name of ['SKILL.md','scripts/tasting.py','scripts/wishlist.py']) {
    assert.equal(readFileSync(join(cwd,'public/wine/skills/log-wine',name),'utf8'),readFileSync('public/wine/'+name,'utf8'));
  }
  const alt = html => html.match(/property="og:image:alt" content="([^"]+)"/)[1];
  const caption = html => html.match(/property="og:description" content="([^"]+)"/)[1];
  for (const tag of ['<title>Wine Journal</title>','<h1>Wine Journal</h1>',
    'property="og:title" content="Wine Journal"', 'name="twitter:title" content="Wine Journal"']) {
    assert.ok(empty.includes(tag));
  }
  assert.ok(empty.includes('href="/" aria-label="Koen’s homepage">Koen’s</a>'));
  assert.match(alt(empty), /“Wine Journal”/);
  assert.match(caption(empty), /^85 wines tasted/);
  assert.doesNotMatch(caption(empty), /Last tried/);
  for (const [kind, name] of [['image','og.jpg'],['video','wine.mp4']]) {
    const url = new URL(empty.match(new RegExp('property="og:'+kind+'" content="([^"]+)"'))[1]);
    assert.equal(url.origin,'https://kvendrik.com');
    assert.equal(url.pathname,'/wine/'+name);
    assert.match(url.searchParams.get('v'),/^[0-9a-f]{12}$/);
    if (kind==='video') assert.ok(empty.includes('id="share-video" href="'+url.href.split("/").pop()+'"'));
    else assert.ok(empty.includes('name="twitter:image" content="'+url.href+'"'));
  }
  const updated = render([{ ...bottle, winery: 'Example Estate', wine: 'Red', grapes: 'Negroamaro',
    region: 'Puglia', rating: 1, vivino_avg: 4.2 }]);
  assert.equal(alt(updated), alt(empty));
  assert.equal(caption(updated), '86 wines tasted. Last tried · Red 2021 by Example Estate · 1.0/5');
  assert.match(updated, /Negroamaro.*?difference −0\.65/);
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
  assert.ok(html.indexOf('</header>') < html.indexOf('id="h-last"'));
  assert.ok(html.indexOf('id="h-last"') < html.indexOf('id="h-taste"'));
  assert.match(caption(html), /Clos &lt;A&gt; 2021 by Hubert Lamy · 5\.0\/5/);
  assert.match(html, /data-wine="Clos &lt;A&gt;" data-winery="Hubert Lamy"/);
  assert.match(html, /src="\/wine\/bottle\.js\?v=/);
  assert.deepEqual(summary(html).slice(0, 2), [total + 2, rated + 1]);
  assert.equal(journal(html).match(/class="bottle"/g).length, 87);
  assert.deepEqual(archive(html), archive(empty));
  assert.ok(profile().includes('Personal average ' + summary(html)[2].toFixed(2)));
  assert.match(profile(), /5.0 — Hubert Lamy Clos &lt;A&gt;/);
  const built = profile();
  render([{ ...bottle, notes: 'Bright & <script>bad()</script>' },
    { ...bottle, winery: 'Hubert Lamy', wine: 'Clos <A>', rating: 5, date: '2026-01-04' }]);
  assert.equal(profile(), built);
  assert.ok(html.indexOf('2026-01-04') < html.indexOf('2026-01-03'));
  assert.match(html, /Bright &amp; &lt;script&gt;/);
  assert.doesNotMatch(html, /<script>bad|<A>|NaN|undefined/);
  assert.match(shelf(html), /id="fame"><li>[\s\S]*?<b>Hubert Lamy/);
  assert.match(shelf(html),/data-winery="Hubert Lamy"[^>]+data-label="pending"/);
  assert.doesNotMatch(wishSection(html), /Gut Oggau|Hubert Lamy/);
  assert.match(journal(html), /id="wine-gutoggau-theodora-2021"/);
  assert.match(journal(html), /Hubert Lamy.*?class="score">5\.0/);
  assert.equal(summary(html)[3], left - 2);
  assert.equal(wishSection(html).match(/>from Pablo</g).length, 51);
  checkCharts(html);
  for (const vintage of ['2022', 'NV', undefined]) {
    const otherYear = render([{ ...bottle, vintage, rating: 4.7 }]);
    assert.match(otherYear, /class="wish"><div><span class="nm"><b>Gut Oggau<\/b><small>Theodora 2021/);
  }
  const anyYear = render([{ ...bottle, winery: 'Vie di Romans', wine: 'Chardonnay', rating: 4.1 }]);
  assert.doesNotMatch(wishSection(anyYear), /Vie di Romans/);
  assert.match(journal(anyYear), /wine-viediromans-chardonnay-2021/);
  const identity = { winery: bottle.winery, wine: bottle.wine, vintage: bottle.vintage };
  writeFileSync(prefsPath, JSON.stringify({ ...prefs, favourites:[{ ...identity, reason:'Smoky <oak>' }],
    wishlistNotes:[{...identity, reason:'Try alongside the 2022'}] }));
  const curated = render([{...bottle,rating:3.1}, {...bottle,rating:3.9,date:'2025-01-03'}]);
  assert.match(curated, /Personal favourites[\s\S]*?Smoky &lt;oak&gt;/);
  assert.match(curated,/Personal favourites[\s\S]*?data-wine="Theodora"[\s\S]*?id="pick-1-bottle-dialog"/);
  const ids = [...curated.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  assert.match(journal(curated), /Why I saved it.*?Try alongside the 2022/);
  assert.doesNotMatch(wishSection(curated), /Try alongside the 2022/);
  assert.match(profile(), /Smoky &lt;oak&gt;/);
  assert.match(curated, /My ratings over time/);
  assert.match(curated, /href="\?group=year-2025#h-journal"/);
  assert.match(journal(curated), /data-name="Gut Oggau Theodora 2021" data-groups="year-2026 year-2025"/);
  assert.match(curated, /data-name="Gut Oggau Theodora 2021"[\s\S]*?datetime="2026-01-03"[\s\S]*?datetime="2025-01-03"/);
  assert.equal(journal(curated).match(/class="bottle"/g).length, 86);
  assert.doesNotMatch(empty, /Personal favourites|My ratings over time/);
  writeFileSync(prefsPath, JSON.stringify(prefs));
  const repeat = render([ { ...bottle, rating: 5 }, { ...bottle, rating: 3, date: '2026-01-05' } ]);
  assert.doesNotMatch(shelf(repeat), /Gut Oggau/);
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
  assert.equal(stats.styles[0].wines.length, 3);
  assert.equal(stats.chart[0].wines.length, 2);
  assert.ok(stats.chart[0].wines.every(w => w.vivino_avg != null && w.score != null));
  assert.equal(stats.styles[0].count, 3);
  assert.equal(stats.chart[0].count, 2);
  assert.equal(signed(stats.chart[0].diff), '+0.15');
  assert.equal(fixed(stats.chart[0].mine), '4.30');
  assert.equal(fixed(stats.chart[0].crowd), '4.15');
});

test('public instructions link to the update helpers', () => {
  const pick = readFileSync('public/wine/skills/pick-wine/SKILL.md','utf8');
  assert.match(pick, /^---\nname: pick-wine/);
  for (const file of ['preferences.json','tastings.json','ratings.csv','wishlist-and-cellar.csv']) {
    assert.ok(pick.includes(file));
  }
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

test('curated choices only reference real entries and cannot leak other fields', () => {
  const identity = { winery: bottle.winery, wine: bottle.wine, vintage: bottle.vintage };
  const doc = {intro:'A', likes:'B', less:'C', curious:'D', favourites:[], wishlistNotes:[]};
  for (const favourites of [[identity, identity],[{...identity, wine:'Unknown'}],[{...identity, private:'Hidden'}]]) {
    assert.throws(() => readPreferences(JSON.stringify({...doc, favourites}), [bottle], []));
  }
  assert.throws(() => readPreferences(JSON.stringify({...doc, wishlistNotes:[identity]}), [], [bottle]));
});

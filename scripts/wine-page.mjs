// Build the page, taste profile and downloadable agent guides from the same journal.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { readTastings, readPreferences } from './wine-journal.mjs';
import { consolidate, summarize, bottleId, norm, key, fixed, signed } from './wine-stats.mjs';

import { esc, title, lastTried, highlights, collection, wishlistView, breakdown, chartGroups } from './wine-entries.mjs';

const DIR = 'public/wine';
const RATINGS = process.env.WINE_RATINGS || `${DIR}/ratings.csv`;

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.length > 1);
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

const history = parseCsv(fs.readFileSync(RATINGS, 'utf8'));
const tastings = readTastings(fs.readFileSync(`${DIR}/tastings.json`, 'utf8'));
const wines = consolidate(history, tastings);
const stats = summarize(wines);
const { ranked, average, paired, styles, chart } = stats;
const top = ranked.slice(0, 5);
// The names a producer goes by: "Sextant / Julien Altaber" -> both; drop "(...)" and a leading Domaine/Maison.
function aliases(name) {
  return name.replace(/\(.*?\)/g, '').split('/').map((n) => norm(n).replace(/^(domaine|maison) /, '')).filter((n) => n.length > 2);
}

// A completed wish leaves the list even when the wine has no score.
function triedProducer(name) {
  const names = aliases(name);
  return wines.some(r => names.some(alias => ` ${norm(r.winery)} `.includes(` ${alias} `)));
}

// Pablo's producers, once each, in his order, from the tables in producers.md.
const display = (name) => name.replace(/\s*\(.*?\)/g, '').trim();
const pablo = new Map();
for (const line of fs.readFileSync(`${DIR}/producers.md`, 'utf8').split('\n')) {
  const r = line.match(/^\| ([^|]+?) \| ★/);
  if (r) pablo.set(norm(display(r[1])), display(r[1]));
}

// A blank wishlist vintage accepts any year. A named vintage needs a confirmed match.
const wishlist = parseCsv(fs.readFileSync(`${DIR}/wishlist-and-cellar.csv`, 'utf8')).filter((w) => w.list === 'wishlist');
function triedWine(w) {
  return wines.find(r => key(r.winery) === key(w.winery) && key(r.wine) === key(w.wine)
    && (!w.vintage || w.vintage === r.vintage));
}

const prefs = readPreferences(fs.readFileSync(`${DIR}/preferences.json`, 'utf8'), wines, wishlist);
const reasons = new Map(prefs.wishlistNotes.map(r => [bottleId(r), r.reason]));
const savedReasons = new Map();
const todo = [];
for (const wish of wishlist) {
  const match = triedWine(wish);
  const reason = reasons.get(bottleId(wish));
  if (!match) todo.push({ ...wish, reason });
  else if (reason) {
    const id = bottleId(match);
    if (!savedReasons.has(id)) savedReasons.set(id, []);
    savedReasons.get(id).push(reason);
  }
}
const producers = [...pablo.values()].filter(name => !triedProducer(name));
const remaining = todo.length + producers.length;
const favourites = prefs.favourites.map(f => ({ ...wines.find(w => bottleId(w) === bottleId(f)), reason: f.reason }));

const summary = [['Tried', stats.total], ['Average', fixed(average)], ['To try', remaining]]
  .map(([name, value]) => `<div><dt class="mono">${name}</dt><dd>${value}</dd></div>`).join('');

const values = chart.flatMap(r => [r.mine, r.crowd]);
const lo = Math.min(3.3, ...values), hi = Math.max(4.5, ...values);
const x = v => fixed((v - lo) / (hi - lo) * 100) + '%';
// Use a stable cover for the journal and refresh the caption with each rated visit.
const latest = tastings.find(t => t.rating != null);
const count = stats.total + (stats.total === 1 ? ' wine tasted.' : ' wines tasted.');
const lastLine = latest && [latest.wine, latest.vintage].filter(Boolean).join(' ') + ' by ' + latest.winery;
const previewDescription = latest && lastLine.length<=106
  ? count + ' Last tried · ' + lastLine + ' · ' + latest.rating.toFixed(1) + '/5'
  : count + ' My ratings, favourites and the bottles I want to try next.';
const journalTitle = 'Koen’s Wine Journal';
const previewAlt = `A burgundy wine glass and “${journalTitle}” printed on a cream label, against a deep red background.`;
if (process.argv.includes('--preview')) {
  // Keep the older PNG address working for existing links.
  const {createCanvas,loadImage} = await import('@napi-rs/canvas');
  const cover = createCanvas(1200,630);
  cover.getContext('2d').drawImage(await loadImage(DIR+'/og.jpg'),0,0);
  fs.writeFileSync(DIR+'/og.png',cover.toBuffer('image/png'));
}

const groups = chartGroups();
const plots = breakdown(wines, ranked, styles, tastings, groups);
const chartRows = chart.map(({id, grape, region, count, mine, crowd, diff, wines}) => {
  const down = diff < 0 ? ' down' : '';
  const a = x(Math.min(mine, crowd)), b = x(Math.max(mine, crowd));
  const url = groups.link('paired', id, grape + ' · ' + region, wines);
  return `<details class="comparison">
    <summary aria-label="${esc(grape)}, ${esc(region)}, ${count} wines, difference ${signed(diff)}">
      <span class="n">${esc(grape)}<small>${esc(region)} · ${count}</small></span>
      <span class="track" aria-hidden="true">
        <i class="seg${down}" style="left:${a};width:calc(${b} - ${a})"></i>
        <i class="dot c${down}" style="left:${x(crowd)}"></i><i class="dot k" style="left:${x(mine)}"></i>
      </span><span class="diff${down}">${signed(diff)}</span>
    </summary>
    <div class="paired">
      <dl><div><dt class="mono">Me</dt><dd>${fixed(mine)}</dd></div><div><dt class="mono">Vivino</dt><dd>${fixed(crowd)}</dd></div></dl>
      <a href="${url}">See ${count} wines <span aria-hidden="true">↓</span></a>
    </div>
  </details>`;
}).join('');
const chartIntro = paired.count
  ? `Across ${paired.count} ${paired.count === 1 ? 'wine' : 'wines'} we both rated, I averaged ${fixed(paired.mine)}. The Vivino average was ${fixed(paired.crowd)}.`
  : 'I’ll compare scores here once I have both ratings for a wine.';
const chartNote = chart.length
  ? `The chart covers ${stats.plotted} distinct wines. Each row needs at least two wines with both scores. Blends count under each listed grape.`
  : 'Each row needs at least two wines with a known grape, region and both scores.';

const md = s => esc(s).replace(/[\r\n]+/g, ' ').replace(/[|]/g, '&#124;');
const profileStats = [
  `${stats.total} distinct wines tried, ${ranked.length} rated. Personal average ${fixed(average)} out of 5.`,
  `${remaining} wishlist entries remain. ${todo.length} of ${wishlist.length} wishlist wines and ${producers.length} of ${pablo.size} suggested producers remain untried.`,
  'Count each producer, wine and vintage once. Use the latest explicit rating. An unscored visit contributes no score. Wishes and cellar entries do not count as tastings.',
  '',
  '## Current preferences',
  '',
  ...[prefs.intro, prefs.likes, prefs.less, prefs.curious].map(md),
  '',
  '## Personal favourites',
  '',
  ...(favourites.length ? favourites.map(f => '- ' + md(title(f)) + (f.reason ? ' — ' + md(f.reason) : '')) : ['No personal favourites marked yet.']),
  '',
  ...(prefs.wishlistNotes.length ? ['## Why I saved these wines', '', ...prefs.wishlistNotes.map(r => '- ' + md(title(r)) + ' — ' + md(r.reason)), ''] : []),
  '## Ratings by grape and region',
  '',
  'Each row needs at least two rated wines. Blends can appear under several grapes. The final columns compare the subset with both scores. Gaps use unrounded means.',
  '',
  '| Grape · region | Rated | My average | Paired | Me (paired) | Vivino | Gap |',
  '|---|---:|---:|---:|---:|---:|---:|',
  ...styles.map(r => {
    const pair = chart.find(p => p.grape === r.grape && p.region === r.region);
    const comparison = pair ? `${pair.count} | ${fixed(pair.mine)} | ${fixed(pair.crowd)} | ${signed(pair.diff)}` : '— | — | — | —';
    return `| ${md(r.grape)} · ${md(r.region)} | ${r.count} | ${fixed(r.mine)} | ${comparison} |`;
  }),
  '',
  paired.count ? `Across all ${paired.count} paired wines, Koen averaged ${fixed(paired.mine)} and Vivino ${fixed(paired.crowd)} (gap ${signed(paired.diff)}).` : 'No paired ratings yet.',
  '',
  '## Highest ratings',
  '',
  ...top.map(r => `- ${r.score.toFixed(1)} — ${md([r.winery, r.wine, r.vintage].filter(Boolean).join(' '))}`)
].join('\n');

const profilePath = `${DIR}/taste-profile.md`;
const profile = fs.readFileSync(profilePath, 'utf8');
const block = /<!-- STATS -->[\s\S]*?<!-- END STATS -->/;
if (!block.test(profile)) throw new Error('Missing wine profile statistics block');
fs.writeFileSync(profilePath, profile.replace(block, () => `<!-- STATS -->\n${profileStats}\n<!-- END STATS -->`));

// Keep existing /wine/SKILL.md and helper URLs valid. Publish a portable directory too.
const log = `${DIR}/skills/log-wine`;
fs.mkdirSync(`${log}/scripts`, { recursive: true });
for (const path of ['SKILL.md', 'scripts/tasting.py', 'scripts/wishlist.py']) {
  fs.copyFileSync(`${DIR}/${path}`, `${log}/${path}`);
}
const assetVersion = file => createHash('sha256').update(fs.readFileSync(DIR + '/' + file)).digest('hex').slice(0,12);
const mediaBase = 'https://kvendrik.com/wine/';
const mediaFile = name => name + '?v=' + assetVersion(name);
const videoFile = mediaFile('wine.mp4');
const presets = JSON.parse(fs.readFileSync(DIR + '/bottles.json', 'utf8'));
const labelAsset = path => fs.existsSync(DIR + '/' + path) && fs.statSync(DIR + '/' + path).size > 0
  ? mediaFile(path) : undefined;
const sections = {
  TITLE: esc(journalTitle),
  LAST: lastTried(tastings, wines, presets, labelAsset),
  BOTTLEVERSION: assetVersion('bottle.js'),
  PREVIEW: mediaBase + mediaFile('og.jpg'), VIDEO: mediaBase + videoFile, VIDEOFILE: videoFile,
  ALT: esc(previewAlt), DESCRIPTION: esc(previewDescription), SUMMARY: summary, INTRO: chartIntro, CHART: chartRows, NOTE: chartNote,
  LEDE: esc(prefs.intro), LIKES: esc(prefs.likes), LESS: esc(prefs.less), CURIOUS: esc(prefs.curious),
  ...highlights(top, favourites, presets, labelAsset),
  ...plots, GROUPS: groups.menu(), LO: lo.toFixed(1), HI: hi.toFixed(1),
  RATED: ranked.length, IMPORTED: history.length,
  JOURNAL: collection(wines, favourites, savedReasons, groups),
  TRY: wishlistView(todo, producers),
  VERSION: assetVersion('journal.js')
};
if ([sections.FAME, sections.PERSONAL].some(html => html.includes('data-label="pending"'))) {
  console.warn('::warning file=public/wine/bottles.json::A favourite needs front artwork. Check the producer, wine and vintage in My favourites.');
}
if (sections.LAST.includes('data-label="pending"')) {
  const latest = tastings.find(t => t.rating != null);
  console.warn('::warning file=public/wine/bottles.json::Front label pending for ' + title(latest) + '. Check the reference photo and exact vintage.');
}
const html = fs.readFileSync('scripts/wine-template.html', 'utf8')
  .replace(/__([A-Z]+)__/g, (_, slot) => {
    if (!Object.hasOwn(sections, slot)) throw new Error(`Unknown wine template slot ${slot}`);
    return sections[slot];
  });
fs.writeFileSync(`${DIR}/index.html`, html);

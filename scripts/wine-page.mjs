// Builds public/wine/index.html from scripts/wine-template.html:
// - writes the full agent instructions from public/wine/llms.txt into the page, so an agent
//   that fetches /wine gets everything in one request and llms.txt stays the single source;
// - combines public tastings with Vivino ratings for the journal, top five and wishlist.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { readTastings } from './wine-journal.mjs';
import { consolidate, summarize, norm, key, fixed, signed } from './wine-stats.mjs';

const DIR = 'public/wine';
const RATINGS = process.env.WINE_RATINGS || `${DIR}/ratings.csv`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
const fameTitle = top.length === 5 ? 'My top five.' : 'My highest ratings.';
const label = r => esc([r.wine, r.vintage].filter(Boolean).join(' '));
const fame = top.map(r => `<li><span><b>${esc(r.winery)}</b><small>${label(r)}</small></span><span class="s">${r.score.toFixed(1)}</span></li>`).join('');

function tastingRow(t) {
  const date = new Date(t.date).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
  const note = t.notes ? `<p>${esc(t.notes)}</p>` : '';
  const score = t.rating == null ? '' : `<span class="score">${t.rating.toFixed(1)}</span>`;
  return `<li><div class="nm"><time class="mono" datetime="${t.date}">${date}</time><b>${esc(t.winery)}</b><small>${label(t)}</small>${note}</div>${score}</li>`;
}

// The export has vintages but no tasting dates. Keep the original scores here
// even if a later visit changes the score used for the rankings.
const archive = history.filter(r => Number(r.my_rating) >= 1 && Number(r.my_rating) <= 5)
  .sort((a, b) => labelKey(a).localeCompare(labelKey(b), 'en'));
function labelKey(r) {
  return norm([r.winery, r.wine, r.vintage].filter(Boolean).join(' '));
}
function vivinoRow(r) {
  const name = r.winery ? esc(r.winery) : label(r);
  const wine = r.winery ? `<small>${label(r)}</small>` : '';
  return `<li><div class="nm"><b>${name}</b>${wine}</div><span class="score">${Number(r.my_rating).toFixed(1)}</span></li>`;
}
const originalRatings = archive.length ? `<div class="vivino" id="vivino">
      <h3 class="mono">My Vivino ratings · ${archive.length}</h3>
      <ul class="try">${archive.slice(0, 3).map(vivinoRow).join('')}</ul>
      ${archive.length > 3 ? `<details class="all"><summary class="mono">${archive.length - 3} more ${archive.length === 4 ? 'rating' : 'ratings'}</summary><ul class="try">${archive.slice(3).map(vivinoRow).join('')}</ul></details>` : ''}
    </div>` : '';
const journal = tastings.length || archive.length ? `<section class="journal" aria-labelledby="h-journal">
    <span class="mono">Tasting journal</span>
    <h2 id="h-journal">What I’ve tried.</h2>
    ${tastings.length ? `<ul class="try">${tastings.slice(0, 5).map(tastingRow).join('')}</ul>` : ''}
    ${tastings.length > 5 ? `<details class="all"><summary class="mono">Earlier tastings</summary><ul class="try">${tastings.slice(5).map(tastingRow).join('')}</ul></details>` : ''}
    ${originalRatings}
  </section>` : '';

// The names a producer goes by: "Sextant / Julien Altaber" -> both; drop "(...)" and a leading Domaine/Maison.
function aliases(name) {
  return name.replace(/\(.*?\)/g, '').split('/').map((n) => norm(n).replace(/^(domaine|maison) /, '')).filter((n) => n.length > 2);
}

// Unscored tastings still count as tried.
function tried(matches) {
  const best = ranked.find(matches);
  if (best) return best.score.toFixed(1);
  return tastings.some(matches) ? 'Tried' : null;
}

function triedProducer(name) {
  const names = aliases(name);
  return tried(r => names.some(alias => ` ${norm(r.winery)} `.includes(` ${alias} `)));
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
  return tried(r => key(r.winery) === key(w.winery) && key(r.wine) === key(w.wine)
    && (!w.vintage || w.vintage === r.vintage));
}

const sortKey = (s) => norm(s).replace(/^(domaine|maison|chateau|r) /, '');
function li(name, sub, score, fromPablo) {
  const label = `<b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
  const right = `${fromPablo ? '<span class="tag">Pablo</span>' : ''}${score ? `<span class="score">${score}</span>` : ''}`;
  return `<li class="${score ? 'tried' : ''}"><span class="nm">${score ? `<s>${label}</s>` : label}</span><span class="rt">${right}</span></li>`;
}
const wishes = wishlist.map(w => ({ ...w, score: triedWine(w) }));
const remaining = wishes.filter(w => !w.score).length;
const own = [...wishes].sort((a, b) => sortKey(a.winery).localeCompare(sortKey(b.winery)))
  .map((w) => li(w.winery, [w.wine, w.vintage].filter(Boolean).join(' '), w.score, false));
const producers = [...pablo.values()].map(name => ({ name, score: triedProducer(name) }));
const producersLeft = producers.filter(p => !p.score).length;
const fromPablo = producers.sort((a, b) => sortKey(a.name).localeCompare(sortKey(b.name)))
  .map((p) => li(p.name, '', p.score, true));
const tryHtml = `<ul class="try">${own.join('')}</ul>
    <details class="all">
      <summary class="mono">Pablo’s producers · ${producersLeft} of ${producers.length} left</summary>
      <ul class="try">${fromPablo.join('')}</ul>
    </details>`;

const summary = [['Tried', stats.total], ['Rated', ranked.length], ['Average', fixed(average)], ['To try', remaining]]
  .map(([name, value]) => `<div><dt class="mono">${name}</dt><dd>${value}</dd></div>`).join('');

const values = chart.flatMap(r => [r.mine, r.crowd]);
const lo = Math.min(3.3, ...values), hi = Math.max(4.5, ...values);
const x = v => fixed((v - lo) / (hi - lo) * 100) + '%';
// Keep familiar examples where available and fill any gaps with other chart rows.
const examples = [['Pinot Noir', 'Burgundy'], ['Negroamaro', 'Puglia'], ['Nebbiolo', 'Piedmont']];
const selected = examples.map(([g, r]) => chart.find(c => key(c.grape) === key(g) && key(c.region) === key(r))).filter(Boolean);
const previewRows = [...new Set([...selected, ...chart])].slice(0, 3);
const previewAlt = ['Pick me a wine.', ...previewRows.map(c => `${c.grape} (${c.region}) ${signed(c.diff)} vs. Vivino.`)].join(' ');
let previewUrl = 'https://kvendrik.com/wine/og.png';
if (process.argv.includes('--preview')) {
  const { renderPreview } = await import('./wine-preview.mjs');
  const png = await renderPreview(previewRows, lo, hi);
  fs.writeFileSync(`${DIR}/og.png`, png);
  previewUrl += '?v=' + createHash('sha256').update(png).digest('hex').slice(0, 12);
}

const chartRows = chart.map(({grape, region, count, mine, crowd, diff}) => {
  const down = diff < 0 ? ' down' : '';
  const a = x(Math.min(mine, crowd)), b = x(Math.max(mine, crowd));
  return `<div class="n"><span>${esc(grape)}<small>${esc(region)} · ${count}</small></span></div>
    <div class="track" role="img" aria-label="My average ${fixed(mine)}, Vivino ${fixed(crowd)}" title="Me ${fixed(mine)} · Vivino ${fixed(crowd)}">
      <div class="seg${down}" style="left:${a};width:calc(${b} - ${a})"></div>
      <div class="dot c${down}" style="left:${x(crowd)}"></div><div class="dot k" style="left:${x(mine)}"></div>
    </div><div class="diff${down}">${signed(diff)}</div>`;
}).join('');
const chartIntro = paired.count
  ? `Across ${paired.count} ${paired.count === 1 ? 'wine' : 'wines'} we both rated, I averaged ${fixed(paired.mine)}. The Vivino average was ${fixed(paired.crowd)}.`
  : 'I’ll compare scores here once I have both ratings for a wine.';
const chartNote = chart.length
  ? `The chart covers ${stats.plotted} distinct wines. Each row needs at least two wines with both scores. Blends count under each listed grape.`
  : 'Each row needs at least two wines with a known grape, region and both scores.';

// Use all personal ratings here, including wines without a Vivino comparison.
const preference = r => `<li><b>${esc(r.grape)} ${r.region === 'elsewhere' ? 'elsewhere' : 'from ' + esc(r.region)}</b>${fixed(r.mine)} on average across ${r.count} wines.</li>`;
const higher = styles.filter(r => r.mine > average).slice(0, 3).map(preference).join('');
const lower = styles.filter(r => r.mine < average).reverse().slice(0, 3).map(preference).join('');

const md = s => esc(s).replace(/[\r\n]+/g, ' ').replace(/[|]/g, '&#124;');
const profileStats = [
  `${stats.total} distinct wines tried, ${ranked.length} rated. Personal average ${fixed(average)} out of 5.`,
  `${remaining} of ${wishes.length} wishlist wines and ${producersLeft} of ${producers.length} suggested producers remain untried.`,
  'Count each producer, wine and vintage once. Use the latest explicit rating. An unscored visit contributes no score. Wishes and cellar entries do not count as tastings.',
  '',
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

const llms = fs.readFileSync(`${DIR}/llms.txt`, 'utf8');
const sections = {
  PREVIEW: previewUrl, ALT: esc(previewAlt), SUMMARY: summary, INTRO: chartIntro, CHART: chartRows, NOTE: chartNote,
  HIGHER: higher, LOWER: lower, JOURNAL: journal, TITLE: fameTitle, FAME: fame,
  LLMS: esc(llms).replace(/&quot;/g, '"'), TRY: tryHtml, LEFT: remaining, WISHES: wishes.length
};
const html = fs.readFileSync('scripts/wine-template.html', 'utf8')
  .replace(/__([A-Z]+)__/g, (_, slot) => {
    if (!Object.hasOwn(sections, slot)) throw new Error(`Unknown wine template slot ${slot}`);
    return sections[slot];
  });
fs.writeFileSync(`${DIR}/index.html`, html);

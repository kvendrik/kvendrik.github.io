// Builds public/wine/index.html from scripts/wine-template.html:
// - writes the full agent instructions from public/wine/llms.txt into the page, so an agent
//   that fetches /wine gets everything in one request and llms.txt stays the single source;
// - combines public tastings with Vivino ratings for the journal, top five and wishlist.
import fs from 'node:fs';
import { readTastings } from './wine-journal.mjs';

const DIR = 'public/wine';
const RATINGS = process.env.WINE_RATINGS || `${DIR}/ratings.csv`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const norm = (s) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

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
// Keep every visit in the journal. Only the latest explicit rating for a
// given wine and vintage counts towards the top five and wishlist scores.
const ratings = new Map();
for (const r of [...tastings, ...history]) {
  const score = r.rating ?? Number(r.my_rating);
  const key = [r.winery, r.wine, r.vintage || ''].map(norm).join('|');
  if (Number.isFinite(score) && score >= 1 && !ratings.has(key)) ratings.set(key, { ...r, score });
}
const ranked = [...ratings.values()].sort((a, b) => b.score - a.score);
const top = ranked.slice(0, 5);
const label = r => esc([r.wine, r.vintage].filter(Boolean).join(' '));
const fame = top.map(r => `<li><span><b>${esc(r.winery)}</b><small>${label(r)}</small></span><span class="s">${r.score.toFixed(1)}</span></li>`).join('');

function tastingRow(t) {
  const date = new Date(t.date).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
  const note = t.notes ? `<p>${esc(t.notes)}</p>` : '';
  const score = t.rating == null ? '' : `<span class="score">${t.rating.toFixed(1)}</span>`;
  return `<li><div class="nm"><time class="mono" datetime="${t.date}">${date}</time><b>${esc(t.winery)}</b><small>${label(t)}</small>${note}</div>${score}</li>`;
}

const recent = tastings.length ? `<section class="journal" aria-labelledby="h-journal">
    <span class="mono">Tasting journal</span>
    <h2 id="h-journal">What I’ve tried.</h2>
    <ul class="try">${tastings.slice(0, 5).map(tastingRow).join('')}</ul>
    ${tastings.length > 5 ? `<details class="all"><summary class="mono">Earlier tastings</summary><ul class="try">${tastings.slice(5).map(tastingRow).join('')}</ul></details>` : ''}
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
  return tried(r => norm(r.winery) === norm(w.winery) && norm(r.wine) === norm(w.wine)
    && (!w.vintage || w.vintage === r.vintage));
}

const sortKey = (s) => norm(s).replace(/^(domaine|maison|chateau|r) /, '');
function li(name, sub, score, fromPablo) {
  const label = `<b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
  const right = `${fromPablo ? '<span class="tag">Pablo</span>' : ''}${score ? `<span class="score">${score}</span>` : ''}`;
  return `<li class="${score ? 'tried' : ''}"><span class="nm">${score ? `<s>${label}</s>` : label}</span><span class="rt">${right}</span></li>`;
}
const own = [...wishlist].sort((a, b) => sortKey(a.winery).localeCompare(sortKey(b.winery)))
  .map((w) => li(w.winery, [w.wine, w.vintage].filter(Boolean).join(' '), triedWine(w), false));
const fromPablo = [...pablo.values()].sort((a, b) => sortKey(a).localeCompare(sortKey(b)))
  .map((p) => li(p, '', triedProducer(p), true));
const tryHtml = `<ul class="try">${own.join('')}</ul>
    <details class="all">
      <summary class="mono">Show Pablo’s ${fromPablo.length} producers</summary>
      <ul class="try">${fromPablo.join('')}</ul>
    </details>`;

const llms = fs.readFileSync(`${DIR}/llms.txt`, 'utf8');
const sections = { JOURNAL: recent, FAME: fame, LLMS: esc(llms).replace(/&quot;/g, '"'), TRY: tryHtml };
const html = fs.readFileSync('scripts/wine-template.html', 'utf8')
  .replace(/__(JOURNAL|FAME|LLMS|TRY)__/g, (_, slot) => sections[slot]);

fs.writeFileSync(`${DIR}/index.html`, html);

// Count a bottle once per producer, cuvée and vintage. Keep visits in the journal.
// Align the matching key with the two Python update helpers.
export const norm = s => (s || '').normalize('NFKD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/ß/g, 'ss').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const key = s => norm(s).replaceAll(' ', '');
export const bottleId = r => [r.winery, r.wine, r.vintage].map(key).join('|');

export function consolidate(history, newestFirst) {
  const wines = new Map();
  for (const row of history) {
    const score = Number(row.my_rating), crowd = Number(row.vivino_avg);
    wines.set(bottleId(row), {
      winery: row.winery, wine: row.wine, vintage: row.vintage,
      grapes: row.grapes, region: row.region, type: row.type, style: row.style,
      score: score >= 1 && score <= 5 ? score : undefined,
      vivino_avg: crowd >= 1 && crowd <= 5 ? crowd : undefined
    });
  }
  for (const t of [...newestFirst].reverse()) {
    const id = bottleId(t);
    const wine = wines.get(id) || { winery: t.winery, wine: t.wine, vintage: t.vintage };
    // A later note without a rating must not erase the last score or wine facts.
    for (const field of ['grapes', 'region', 'type', 'vivino_avg']) {
      if (t[field] != null) wine[field] = t[field];
    }
    if (t.region) delete wine.style;
    if (t.rating != null) wine.score = t.rating;
    wines.set(id, wine);
  }
  return [...wines.values()];
}

const regions = [
  ['Burgundy', /\b(burgundy|bourgogne|cote de nuits|cote de beaune|cote chalonnaise|maconnais|chablis)\b/],
  ['Puglia', /\b(puglia|salento|apulia|castel del monte)\b/],
  ['Tuscany', /\b(tuscany|toscana|tuscan|chianti|montalcino)\b/],
  ['Piedmont', /\b(piedmont|piemonte|barolo|barbaresco|langhe|barbera d alba|barbera d asti)\b/],
  ['Veneto', /\b(veneto|valpolicella|ripasso)\b/],
  ['Beaujolais', /\b(beaujolais|brouilly|morgon|fleurie)\b/]
];
const varieties = new Map([
  ['pinotnero', 'Pinot Noir'], ['spatburgunder', 'Pinot Noir'], ['corvinaveronese', 'Corvina']
]);

function groupsFor(wine) {
  if (!wine.grapes || !wine.region) return [];
  const area = norm(wine.region + ' ' + (wine.style || ''));
  const region = regions.find(([, re]) => re.test(area))?.[0] || wine.region.trim();
  const grapes = wine.grapes.split(';').map(s => s.trim()).filter(Boolean);
  return grapes.map(g => {
    const grape = varieties.get(key(g)) || g;
    // Keep the original red Pinot comparison separate from sparkling wine.
    const elsewhere = key(grape) === 'pinotnoir' && region !== 'Burgundy'
      && !/sparkling|champagne|white|rose/.test(norm(wine.type + ' ' + region));
    return [grape, elsewhere ? 'elsewhere' : region];
  });
}

// Work in hundredths before averaging to avoid rounding a 4.125 down to 4.12.
export const mean = (rows, field) => rows.length
  ? rows.reduce((sum, r) => sum + Math.round(100 * r[field]), 0) / rows.length / 100 : null;
export const fixed = n => n == null ? '—' : (Math.round((n + 1e-10) * 100) / 100).toFixed(2);
export function signed(n) {
  const amount = Math.round((Math.abs(n) + 1e-10) * 100);
  return (amount ? (n < 0 ? '−' : '+') : '') + (amount / 100).toFixed(2);
}

function comparison(rows) {
  const mine = mean(rows, 'score'), crowd = mean(rows, 'vivino_avg');
  return { count: rows.length, mine, crowd, diff: rows.length ? mine - crowd : null };
}

export function summarize(wines) {
  const ranked = wines.filter(w => w.score != null).sort((a, b) => b.score - a.score);
  const pairs = ranked.filter(w => w.vivino_avg != null);
  const groups = new Map();
  for (const w of ranked) {
    for (const [grape, region] of groupsFor(w)) {
      const id = key(grape) + '|' + key(region);
      if (!groups.has(id)) groups.set(id, { grape, region, rows: new Set() });
      groups.get(id).rows.add(w);
    }
  }
  const styles = [], chart = [], plotted = new Set();
  for (const { grape, region, rows } of groups.values()) {
    if (rows.size < 2) continue;
    const all = [...rows];
    styles.push({ grape, region, count: all.length, mine: mean(all, 'score') });
    const matched = all.filter(w => w.vivino_avg != null);
    if (matched.length < 2) continue;
    matched.forEach(w => plotted.add(w));
    chart.push({ grape, region, ...comparison(matched) });
  }
  styles.sort((a, b) => b.mine - a.mine || b.count - a.count);
  chart.sort((a, b) => b.diff - a.diff || b.count - a.count);
  return { total: wines.length, ranked, average: mean(ranked, 'score'), paired: comparison(pairs),
    plotted: plotted.size, styles, chart };
}

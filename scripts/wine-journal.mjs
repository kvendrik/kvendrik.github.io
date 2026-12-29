import { bottleId } from './wine-stats.mjs';

// The public journal is separate from the original Vivino export.
export function readTastings(json) {
  const rows = JSON.parse(json);
  if (!Array.isArray(rows)) throw new Error('Expected an array of tastings');
  const fields = new Set(['date', 'winery', 'wine', 'vintage', 'rating', 'notes', 'grapes', 'region', 'country', 'type', 'vivino_avg']);
  for (const [i, t] of rows.entries()) {
    const fail = field => { throw new Error(`Invalid ${field} in tasting ${i + 1}`); };
    if (!t || typeof t !== 'object' || Object.keys(t).some(k => !fields.has(k))) fail('fields');
    for (const key of ['date', 'winery', 'wine', 'vintage', 'notes', 'grapes', 'region', 'country', 'type']) {
      if (!['date', 'winery', 'wine'].includes(key) && !(key in t)) continue;
      if (typeof t[key] !== 'string' || !t[key].trim() || t[key].length > (key === 'notes' ? 1600 : 160)) fail(key);
    }
    const date = new Date(t.date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date) || isNaN(date) || date.toISOString().slice(0, 10) !== t.date) fail('date');
    if (t.vintage && !/^([12]\d{3}|NV)$/.test(t.vintage)) fail('vintage');
    if ('vivino_avg' in t && !(Number.isFinite(t.vivino_avg) && t.vivino_avg >= 1 && t.vivino_avg <= 5)) fail('vivino_avg');
    if ('rating' in t && !(t.rating >= 1 && t.rating <= 5 && typeof t.rating === 'number' && Number.isInteger(t.rating * 10))) fail('rating');
  }
  return rows.reverse().sort((a, b) => b.date.localeCompare(a.date));
}



// Keep editorial choices independent of computed ranking and the untouched export.
export function readPreferences(json, wines, wishes) {
  const prefs = JSON.parse(json);
  const fields = ['intro', 'likes', 'less', 'curious', 'favourites', 'wishlistNotes'];
  const valid = value => typeof value === 'string' && value.trim() && value.length <= 400;
  if (Object.keys(prefs).some(k => !fields.includes(k)) || fields.slice(0, 4).some(k => !valid(prefs[k]))) {
    throw Error('Check wine preference fields');
  }
  for (const [field, source] of [['favourites', wines], ['wishlistNotes', wishes]]) {
    const ids = new Set(source.map(bottleId));
    if (!Array.isArray(prefs[field])) throw Error('Expected array for ' + field);
    for (const entry of prefs[field]) {
      if (!entry || !valid(entry.wine) || typeof entry.winery !== 'string' ||
          Object.keys(entry).some(k => !['wine','winery','vintage','reason'].includes(k)) ||
          ('vintage' in entry && (typeof entry.vintage !== 'string' || !/^(?:[12][0-9]{3}|NV)$/.test(entry.vintage))) ||
          ((field === 'wishlistNotes' || 'reason' in entry) && !valid(entry.reason)) ||
          !ids.delete(bottleId(entry))) throw Error('Invalid, duplicate or unmatched entry in ' + field);
    }
  }
  return prefs;
}

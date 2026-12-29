import { areaFor, bottleId, grapeName, norm, mean, fixed } from './wine-stats.mjs';

export const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const title = r => [r.winery, r.wine, r.vintage].filter(Boolean).join(' ');
export const anchor = r => 'wine-' + bottleId(r).replaceAll('|', '-').replace(/-$/, '');
const alpha = (a,b) => norm(title(a)).localeCompare(norm(title(b)), 'en');
const dateText = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
const date = d => `<time class="mono" datetime="${d}">${dateText.format(new Date(d))}</time>`;
const note = s => s ? `<p class="remark">${esc(s)}</p>` : '';
const score = n => n == null ? '' : `<span class="score">${Number(n).toFixed(1)}</span>`;
const name = w => {
  const subtitle = [w.winery && w.wine, w.vintage].filter(Boolean).join(' ');
  return `<span class="nm"><b>${esc(w.winery || w.wine)}</b>${subtitle ? `<small>${esc(subtitle)}</small>` : ''}</span>`;
};
const visit = t => `<div class="visit"><div>${date(t.date)}${note(t.notes)}</div>${score(t.rating)}</div>`;
const type = w => w.type?.replace(/ wine$/i,'') || 'Unknown';
const grapes = w => (w.grapes || '').split(';').map(g => g.trim()).filter(Boolean);

export function highlights(top, favourites, tastings) {
  function row(w, rating, when, reason) {
    return `<li><a href="#${anchor(w)}"><div>${when ? date(when) : ''}${name(w)}${note(reason)}</div>${score(rating)}</a></li>`;
  }
  return {
    PERSONAL: favourites.length ? `<h3>Personal favourites</h3><ul class="rows">${favourites.map(w => row(w, w.score, null, w.reason)).join('')}</ul>` : '',
    FAME: top.map(w => row(w,w.score)).join(''),
    RECENT: tastings.length ? `<h3>Recently tried</h3><ul class="rows recent">${tastings.slice(0,5).map(t => row(t, t.rating, t.date, t.notes)).join('')}</ul>` : ''
  };
}

// Render every wine in HTML. The client only filters, reorders and reveals these rows.
export function collection(wines, favourites) {
  const hearts = new Set(favourites.map(bottleId));
  return [...wines].sort((a,b) => (b.visits[0]?.date || '').localeCompare(a.visits[0]?.date || '') || alpha(a,b)).map(w => {
    const area = areaFor(w);
    const places = [...new Set([w.region, area, w.country].filter(Boolean))];
    const facts = [type(w) === 'Unknown' ? '' : type(w), places.join(', '), grapes(w).join(', ')].filter(Boolean);
    const original = w.original ? `<div class="visit imported"><span>My Vivino rating</span>${score(w.original.my_rating)}</div>` : '';
    const data = {
      name: title(w), type: type(w), country: w.country || 'Unknown', region: area || 'Unknown',
      grape: grapes(w).map(grapeName).join(';') || 'Unknown', rating: w.score ?? '', date: w.visits[0]?.date || ''
    };
    const attrs = Object.entries(data).map(([k,v]) => `data-${k}="${esc(v)}"`).join(' ');
    const heart = hearts.has(bottleId(w)) ? '<span class="heart" aria-label="Personal favourite">♥</span>' : '';
    return `<li class="bottle" id="${anchor(w)}" ${attrs}><details>
      <summary>${name(w)}${heart}${score(w.score)}</summary>
      <div class="history">${facts.length ? `<p>${esc(facts.join(' · '))}</p>` : ''}
      ${w.visits.map(visit).join('')}${original}
      ${w.vivino_avg != null ? `<div class="visit crowd"><span>Vivino average</span>${w.vivino_avg}</div>` : ''}
      </div></details></li>`;
  }).join('\n');
}

export function wishlistView(wishes, producers, reasons) {
  function item(w) {
    const reason = reasons.find(r => bottleId(r) === bottleId(w))?.reason;
    const content = `<div>${name(w)}${note(reason)}</div>`;
    return w.match ? `<li><a href="#${anchor(w.match)}">${content}${score(w.match.score) || '<span class="mono">Tried</span>'}</a></li>`
      : `<li class="wish">${content}</li>`;
  }
  const todo = wishes.filter(w => !w.match).sort(alpha);
  const done = wishes.filter(w => w.match).sort(alpha);
  const suggestions = producers.map(p => {
    const text = esc(p.name);
    return `<li>${p.match ? `<a href="#${anchor(p.match)}"><s>${text}</s>${score(p.match.score) || 'Tried'}</a>` : text}</li>`;
  });
  return `<h3>Bottles <sup>${todo.length}</sup></h3>
    ${todo.length ? `<ul class="rows">${todo.map(item).join('')}</ul>` : '<p>All caught up.</p>'}
    <details class="fold" id="producers"><summary>Pablo’s producers <sup>${producers.filter(p => !p.match).length} left</sup></summary>
    <p class="note">A list of Burgundy producers my friend Pablo recommended.</p><ul class="producers">${suggestions.join('')}</ul></details>
    ${done.length ? `<details class="fold" id="tried"><summary>Already tried <sup>${done.length}</sup></summary>
    <ul class="rows done">${done.map(item).join('')}</ul></details>` : ''}`;
}

export function breakdown(wines, ranked, styles, tastings) {
  function counts(fn) {
    const groups = new Map();
    wines.forEach(w => groups.set(fn(w), (groups.get(fn(w)) || 0) + 1));
    return [...groups].sort(([a,x],[b,y]) => y - x || a.localeCompare(b, 'en'));
  }
  function bars(items, limit) {
    const max = limit || Math.max(...items.map(r => r[1]), 1);
    return items.map(([name, value, label]) => `<li><span>${esc(name)}</span><i aria-hidden="true" style="--width:${fixed(100*value/max)}%"></i><b>${esc(label ?? value)}</b></li>`).join('');
  }
  const histogram = [[4.5,5],[4,4.4],[3.5,3.9],[3,3.4],[1,2.9]].map(([lo,hi]) =>
    [lo.toFixed(1) + '–' + hi.toFixed(1), ranked.filter(w => w.score >= lo && w.score <= hi).length]);
  const best = styles.slice(0,5).map(s => [s.grape + ' · ' + s.region + ' (' + s.count + ')', s.mine, fixed(s.mine)]);
  const yearly = new Map();
  for (const t of tastings) if (t.rating != null) {
    const year = t.date.slice(0,4);
    if (!yearly.has(year)) yearly.set(year, []);
    yearly.get(year).push(t);
  }
  const years = [...yearly].map(([y,rows]) => [y + ' (' + rows.length + ')', mean(rows, 'rating'), fixed(mean(rows,'rating'))]);
  return {
    COUNTRIES: bars(counts(w => w.country || 'Unknown')),
    TYPES: bars(counts(type)), SCORES: bars(histogram),
    STYLES: best.length ? `<h3>Highest rated styles</h3><ul class="bars wide">${bars(best,5)}</ul><p class="note">My average across at least two rated wines. The number in brackets is the sample size.</p>` : '',
    YEARS: years.length >= 2 ? `<h3>My ratings over time</h3><ul class="bars">${bars(years,5)}</ul><p class="note">Yearly averages across dated, scored tastings, including repeat visits. The number in brackets counts visits.</p>` : ''
  };
}

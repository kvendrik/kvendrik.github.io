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

// Glass and shape can be shared. Printed artwork belongs to one exact bottle.
export function bottleStyle(wine, presets, resolveAsset = path => path) {
  const identity = bottleId(wine);
  const family = bottleId({ ...wine, vintage:'' });
  const exact = presets.find(p => bottleId(p) === identity);
  const preset = exact || presets.find(p => !p.vintage && bottleId(p) === family) || {};
  const defaults = {
    shape: 'burgundy',
    glass: /^red/i.test(type(wine)) ? 'forest' : 'olive',
    label: 'pending'
  };
  const enums = { shape:['burgundy','bordeaux','flute'], glass:['olive','forest','amber','clear'], neck:['shield','band','line','collar'] };
  for (const [k,values] of Object.entries(enums)) {
    if (values.includes(preset[k])) defaults[k] = preset[k];
  }
  for (const field of ['paper','ink','foil']) {
    if (/^#[0-9a-f]{6}$/i.test(preset[field] || '')) defaults[field] = preset[field];
  }
  for (const side of ['front','back']) {
    const path = exact?.[side];
    if (typeof path !== 'string' || !/^labels\/[a-z0-9][a-z0-9_-]*\.(png|webp|jpg)$/i.test(path)) continue;
    const file = resolveAsset(path);
    if (file) defaults[side] = file;
  }
  if (defaults.front) {
    defaults.label = 'artwork';
    const maxTop = defaults.shape === 'bordeaux' ? 166 : 108;
    for (const [field,max] of [['frontWidth',128],['frontHeight',defaults.shape === 'bordeaux' ? 125 : 80]]) {
      const value = exact[field];
      if (Number.isFinite(value) && value >= 20 && value <= max) defaults[field] = value;
    }
    const bottom = exact.frontBottom;
    if (Number.isFinite(bottom) && bottom >= 12 && bottom+(defaults.frontHeight || 78) <= maxTop) {
      defaults.frontBottom = bottom;
    }
  } else if (exact?.label === 'pearl' && identity === 'rosaliecurtin|daughterofpearl|2023') {
    defaults.label = 'pearl';
  }
  return defaults;
}

function bottleView(w, presets, resolveAsset, id) {
  const featured = id === 'last';
  const uid = value => featured ? value : id + '-' + value;
  const style = bottleStyle(w, presets, resolveAsset);
  const bordeaux = style.shape === 'bordeaux';
  const diameter = bordeaux ? 76 : 80;
  const width = Math.round(diameter * Math.sin(Math.min(Math.PI/2,(style.frontWidth || 120) / diameter)));
  const height = style.frontHeight || 78;
  const colours = {
    clear:['#997639','#fff3c9','#f7d67c','#ffe8a6','#a57b35','#ffe6ab'],
    forest:['#101012','#3e3d40','#121213','#1d1b20','#0f0d0e','#303033'],
    amber:['#3b1a09','#855223','#462309','#5c3216','#2d1408','#603619'],
    olive:['#181812','#514b2a','#29260f','#373011','#121207','#393627']
  };
  const stops=colours[style.glass].map((c,i)=>`<stop offset="${[0,.14,.26,.72,.94,1][i]}" stop-color="${c}"/>`).join('');
  const attr = Object.entries({wine:w.wine, winery:w.winery, vintage:w.vintage, region:w.region,
    country:w.country, grapes:w.grapes, type:w.type && type(w), ...style})
    .filter(([,v]) => v).map(([field,v]) => `data-${field.replace(/[A-Z]/g, c => '-'+c.toLowerCase())}="${esc(v)}"`).join(' ');
  return `<div class="bottle-slot">
        <div class="turntable" ${attr}>
          <div class="stage">
            <div class="ground"></div>
            <svg class="bottle-still" aria-hidden="true" viewBox="0 0 100 310">
              <defs><linearGradient id="${uid('glass-shade')}">${stops}</linearGradient></defs>
              <path fill="url(#${uid('glass-shade')})" d="M37 9Q50 6 63 9V14H65V23H63${bordeaux ? 'L64 88C64 113 88 102 88 148V296Q88 306 78 306H22Q12 306 12 296V148C12 102 36 113 36 88L37 23' : 'C64 116 90 106 90 175V296Q90 306 78 306H22Q10 306 10 296V175C10 106 36 116 37 23'}H35V14H37Z"/>
              ${style.foil ? `<path fill="${style.foil}" d="M37 9Q50 6 63 9V14H65V23H63L65 59H35L37 23H35V14H37Z"/>` : ''}
              ${style.neck==='collar' ? '<path fill="#fffaf0" d="M36 59H64V85H36Z"/>' : ''}
              ${style.neck==='band' ? '<path fill="#fffaf0" d="M35 48H65V55H35Z"/>' : ''}
              ${style.neck==='line' ? '<path stroke="#354436" d="M35 54H65"/>' : ''}
              ${style.neck==='shield' && w.vintage ? `<path fill="#faf2e5" d="M50 101L68 108Q66 125 50 135Q34 125 32 108Z"/><text x="50" y="120" text-anchor="middle" fill="#263e61" font-size="8">${esc(w.vintage)}</text>` : ''}
              ${style.front ? `<image href="/wine/${esc(style.front)}" x="${50-width/2}" y="${306-(style.frontBottom || 27)-height}" width="${width}" height="${height}" preserveAspectRatio="none"/>` : ''}
            </svg>
            <canvas hidden class="wine-model" role="slider" tabindex="0" aria-label="Rotate ${esc(title(w))}" aria-valuemin="0" aria-valuemax="359" aria-valuenow="0" aria-describedby="${uid('turn-hint')}"></canvas>
          </div>
          <div class="turn-tools" role="group" aria-label="Bottle view" hidden>
            <button type="button" data-face="front" aria-pressed="true"><svg aria-hidden="true" viewBox="0 0 16 24"><path d="M11 5 4 12l7 7"/></svg><span>Front</span></button>
            <button type="button" class="spin-action" aria-label="Spin bottle once">360°</button>
            <button type="button" data-face="back" aria-pressed="false"><span>Back</span><svg aria-hidden="true" viewBox="0 0 16 24"><path d="m5 5 7 7-7 7"/></svg></button>
          </div>
          <small class="label-status mono" role="status"${style.label === 'pending' ? '' : ' hidden'}>Front label pending</small>
          <span id="${uid('turn-hint')}" hidden>Drag sideways to rotate. Tap or press Enter to enlarge. Left or Home shows the front. Right or End shows the back. Pinch, scroll or use plus and minus to zoom. Drag vertically to move up or down. Press 0 to reset zoom.</span>
        </div>
      ${featured ? '' : `<button type="button" class="enlarge" id="${uid('enlarge')}" aria-label="Enlarge ${esc(title(w))}" aria-haspopup="dialog" hidden>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6"/></svg>
      </button>`}
    <dialog class="bottle-dialog" id="${uid('bottle-dialog')}" aria-label="${esc(title(w))}">
      <button type="button" class="exit-bottle" id="${uid('exit-bottle')}" aria-label="Close bottle view" autofocus><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 5 14 14M5 19 19 5"/></svg></button>
    </dialog>
  </div>`;
}

// readTastings sorts by tasting date, and by file order for visits on the same day.
// The featured score and note must belong to this particular visit.
export function lastTried(tastings, wines, presets, resolveAsset) {
  const visit = tastings.find(t => t.rating != null);
  if (!visit) return '';
  const w = wines.find(item => bottleId(item) === bottleId(visit));
  const origin = [w.region,w.country].filter(Boolean).join(', ');
  const facts = [grapes(w).join(', ') || (type(w) !== 'Unknown' && type(w)),origin].filter(Boolean);
  return `<section class="latest" aria-labelledby="h-last">
    <h2 id="h-last">Last tried.</h2>
    <div class="latest-row">
      ${bottleView(w,presets,resolveAsset,'last')}
      <div class="latest-text">
        ${date(visit.date)}
        <h3>${esc(w.wine)}</h3>
        <p class="maker">${esc([w.winery,w.vintage].filter(Boolean).join(' · '))}</p>
        ${facts.length ? `<p class="provenance">${facts.map(esc).join('<br>')}</p>` : ''}
        <p class="last-score" aria-label="My rating ${visit.rating.toFixed(1)} out of 5">${visit.rating.toFixed(1)}<small> / 5</small></p>
        ${visit.notes ? `<p class="remark">${esc(visit.notes)}</p>` : ''}
        <a href="#${anchor(w)}">View tasting <span aria-hidden="true">↓</span></a>
      </div>
    </div>
  </section>`;
}

export function highlights(top, favourites, presets, resolveAsset) {
  function row(w, i, group) {
    const id = (group === top ? 'rank-' : 'pick-') + (i+1);
    return `<li>${bottleView(w,presets,resolveAsset,id)}
      <a href="#${anchor(w)}">${score(w.score)}${name(w)}${note(w.reason)}</a>
    </li>`;
  }
  return {
    PERSONAL: favourites.length ? `<h3>Personal favourites</h3><ul class="shelf">${favourites.map(row).join('')}</ul>` : '',
    FAME: top.map(row).join('')
  };
}

// Render every wine in HTML. The client only filters, reorders and reveals these rows.
export function collection(wines, favourites, savedReasons, groups) {
  const hearts = new Set(favourites.map(bottleId));
  return [...wines].sort((a,b) => (b.visits[0]?.date || '').localeCompare(a.visits[0]?.date || '') || alpha(a,b)).map(w => {
    const area = areaFor(w);
    const places = [...new Set([w.region, area, w.country].filter(Boolean))];
    const facts = [type(w) === 'Unknown' ? '' : type(w), places.join(', '), grapes(w).join(', ')].filter(Boolean);
    const original = w.original ? `<div class="visit imported"><span>My Vivino rating</span>${score(w.original.my_rating)}</div>` : '';
    const data = {
      name: title(w), groups: groups.forWine(w), type: type(w), country: w.country || 'Unknown', region: area || 'Unknown',
      grape: grapes(w).map(grapeName).join(';') || 'Unknown', rating: w.score ?? '', date: w.visits[0]?.date || ''
    };
    const attrs = Object.entries(data).map(([k,v]) => `data-${k}="${esc(v)}"`).join(' ');
    const heart = hearts.has(bottleId(w)) ? '<span class="heart" aria-label="Personal favourite">♥</span>' : '';
    const [latest, ...earlier] = w.visits;
    const when = latest ? `<span class="stamp">${date(latest.date)}${earlier.length ? ` · ${w.visits.length} tastings` : ''}</span>` : '';
    const reaction = latest?.notes ? `<span class="remark">${esc(latest.notes)}</span>` : '';
    const previous = latest && latest.rating == null && w.score != null;
    const rating = previous ? `<span class="prior"><span class="mono">Prior</span>${score(w.score)}</span>` : score(w.score);
    const heading = `<span class="entry-text">${when}${name(w)}${reaction}</span>${heart}${rating}`;
    const reasons = savedReasons.get(bottleId(w)) || [];
    const detail = [
      facts.length ? `<p>${esc(facts.join(' · '))}</p>` : '',
      ...reasons.map(reason => `<p class="remark"><b>Why I saved it</b> · ${esc(reason)}</p>`),
      ...earlier.map(visit), original,
      w.vivino_avg != null ? `<div class="visit crowd"><span>Vivino average</span>${w.vivino_avg}</div>` : ''
    ].join('');
    // A date-only entry needs no empty disclosure. Keep it linkable like any other wine.
    const content = detail
      ? `<details><summary class="entry">${heading}</summary><div class="history">${detail}</div></details>`
      : `<div class="entry" tabindex="-1">${heading}</div>`;
    return `<li class="bottle" id="${anchor(w)}" ${attrs}>${content}</li>`;
  }).join('\n');
}

export function wishlistView(todo, producers) {
  const entries = [...todo, ...producers.map(winery => ({ winery, pablo: true }))].sort(alpha);
  if (!entries.length) return '<p>All caught up.</p>';
  const items = entries.map(w => {
    const source = w.pablo ? '<span class="source">from Pablo</span>' : '';
    return `<li class="wish"><div>${name(w)}${note(w.reason)}</div>${source}</li>`;
  });
  return `<p class="mono" id="wish-count">${todo.length} ${todo.length === 1 ? 'bottle' : 'bottles'} · ${producers.length} ${producers.length === 1 ? 'producer' : 'producers'}</p>
    <ul class="rows" id="wishes" aria-labelledby="h-try">${items.join('')}</ul>
    <button class="btn" type="button" hidden id="more-wishes" aria-controls="wishes">Show full wishlist</button>`;
}

// Each glass has a journal link and a preview based on the same wines.
const glasses = {
  Red: `<ellipse cx="48" cy="21" rx="24" ry="3"/>
    <path d="M24 21C22 34 14 48 15 61Q17 84 46 86L46 120Q46 125 27 127Q20 131 48 131T69 127Q50 125 50 120L50 86Q79 84 81 61C82 48 74 34 72 21"/>
    <path fill="currentColor" d="M18 57C30 62 62 51 78 57Q79 81 48 83Q17 81 18 57"/>
    <path d="M18 57Q41 49 78 57M27 30L23 43M22 47l-1 4"/>
    <path stroke="var(--paper)" d="M24 63q2 10 14 14m5 1h2M78 57q-15 9-60 1"/> `,
  White: `<ellipse cx="48" cy="18" rx="18" ry="2.5"/>
    <path d="M30 18C28 36 21 43 23 58Q25 74 43 79Q47 80 46 89L46 119Q46 125 29 127Q23 131 48 131T67 127Q50 125 50 119V89Q49 80 53 79Q71 74 73 58C75 43 68 36 66 18"/>
    <path d="M26 51Q48 56 70 51C70 82 26 82 26 51Z" fill="var(--fill)"/>
    <path d="M26 51Q48 47 70 51M32 30l-4 14M34 65l3 3m4 2 4 2M42 127h10"/> `,
  Sparkling: `<ellipse cx="48" cy="6" rx="13" ry="2"/>
    <path d="M35 6C32 32 32 65 43 79Q47 83 46 94V120Q46 125 30 127Q24 131 48 131T66 127Q50 125 50 120V94Q49 83 53 79C64 65 64 32 61 6"/>
    <path d="M37 24Q49 27 59 24C61 52 54 74 48 78C42 74 35 52 37 24Z" fill="var(--band)"/>
    <g fill="currentColor" stroke="none"><circle cx="47" cy="64" r="1.5"/><circle cx="50" cy="55" r="1.4"/><circle cx="45" cy="46" r="1.8"/><circle cx="53" cy="43" r="1.1"/><circle cx="48" cy="34" r="1.7"/><circle cx="52" cy="19" r="1.6"/><circle cx="45" cy="15" r="1.2"/></g>`,
  Dessert: `<ellipse cx="48" cy="49" rx="18" ry="2.8"/>
    <path d="M30 49Q30 60 26 72Q23 91 45 95Q50 108 44 120Q43 124 31 127Q24 131 48 131T65 127Q53 124 52 120Q46 108 51 95Q73 91 70 72Q66 60 66 49"/>
    <path fill="currentColor" d="M29 70Q48 66 67 70Q69 91 48 92Q27 91 29 70"/>
    <path stroke="var(--paper)" d="M29 71Q48 75 67 71M34 77q1 6 8 9"/><path d="M34 56l-2 8"/> `,
  Orange: `<ellipse cx="48" cy="27" rx="20" ry="3"/>
    <path d="M28 27L20 58Q18 79 44 85Q46 85 46 90V120Q46 124 29 127Q22 131 48 131T67 127Q50 124 50 120V90Q50 85 52 85Q78 79 76 58L68 27"/>
    <path fill="var(--down)" d="M24 55Q48 60 72 55Q77 79 48 82Q19 79 24 55Z"/>
    <path d="M24 55Q48 50 72 55M31 36l-3 11M29 63q2 8 10 11m4 1 2 1"/>`,
  Rosé: `<ellipse cx="48" cy="36" rx="30" ry="3"/>
    <path d="M18 36Q21 64 46 70V121Q44 126 27 128Q24 131 48 131T69 128Q52 126 50 121V70Q75 64 78 36Z"/>
    <path fill="var(--down)" d="M24 46Q48 51 72 46Q48 85 24 46Z"/>`
};
const plain = `<ellipse cx="48" cy="26" rx="22" ry="3"/>
  <path d="M26 26C26 49 8 75 43 85Q47 86 46 93V119Q46 125 27 128Q23 131 48 131T69 128Q50 125 50 119V93Q49 86 53 85C88 75 70 49 70 26"/>
  <path d="M29 40l-3 15m0 7 1 4M69 69q-3 6-10 8"/>`;

function flight(types, wines) {
  return types.map(([label,count]) => {
    const rated = wines.filter(w => type(w) === label && w.score != null);
    const share = Math.round(100 * count / wines.length);
    const average = rated.length ? fixed(mean(rated, 'score')) + ' average' : 'Unrated';
    return `<li><a href="?type=${encodeURIComponent(label)}#h-journal" data-detail="${share}% of total · ${average}">
    <svg aria-hidden="true" viewBox="0 0 96 138" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${Object.hasOwn(glasses,label) ? glasses[label] : plain}</svg>
    <b>${count}</b><span>${esc(label)}</span></a></li>`;
  }).join('');
}

// A common scale across all rows. One bottle represents one distinct wine.
function rack(countries) {
  const max = countries[0]?.[1] || 1;
  const rows = countries.map(([label,count]) => {
    const bottles = Array.from({length:count}, (_,i) => `<use href="#mini-bottle" x="${12*i}"/>`).join('');
    return `<li><a href="?country=${encodeURIComponent(label)}#h-journal"><span>${esc(label)}</span>
      <svg viewBox="0 0 ${max*12} 32" preserveAspectRatio="xMinYMid meet" aria-hidden="true">${bottles}</svg><b>${count}</b></a></li>`;
  });
  const group = items => `<ul class="rack">${items.join('')}</ul>`;
  return group(rows.slice(0,5)) + (rows.length > 5
    ? `<details class="fold"><summary>Other origins <sup>${rows.length - 5}</sup></summary>${group(rows.slice(5))}</details>` : '');
}

// Use the same score boundaries for the plot and the journal menu.
const ranges = [[1,2.9],[3,3.4],[3.5,3.9],[4,4.4],[4.5,5]];
function distribution(ranked) {
  const bins = ranges.map(([lo,hi]) => {
    const min = lo.toFixed(1), max = hi.toFixed(1);
    const wines = ranked.filter(w => w.score >= lo && w.score <= hi);
    const count = wines.length;
    const detail = count ? ' · ' + count + (count === 1 ? ' wine' : ' wines') + ' · ' +
      Math.round(100 * count / ranked.length) + '% · Avg. ' + fixed(mean(wines, 'score')) : '';
    return { label: min + '–' + max, id: min + '-' + max, count, detail };
  });
  const columns = 5, height = Math.max(1, ...bins.map(({count}) => Math.ceil(count/columns))) * 10;
  const scores = bins.map(({label, id, count, detail}) => {
    const dots = Array.from({length:count}, (_,i) =>
      `<circle cx="${5+10*(i%columns)}" cy="${height-5-10*Math.floor(i/columns)}" r="4"/>`).join('');
    const content = `<b>${count}</b><svg viewBox="0 0 50 ${height}" aria-hidden="true">${dots}</svg><span>${label}</span>`;
    return count
      ? `<li><a href="?rating=${id}#h-journal" data-detail="${detail}" aria-label="${count} ${count === 1 ? 'wine' : 'wines'} rated ${label}">${content}</a></li>`
      : `<li><div aria-label="No wines rated ${label}">${content}</div></li>`;
  }).join('');
  return {
    SCORES: scores,
    RANGES: bins.map(({id,label}) => `<option value="${id}">${label}</option>`).join('')
  };
}

// A chart must open the exact bottles behind a number, including blends, distinct
// vintages and the subset for which Vivino also has a rating.
export function chartGroups() {
  const membership = new Map(), options = new Map();
  function link(kind, id, label, wines) {
    const value = kind + '-' + id;
    if (!options.has(kind)) options.set(kind, []);
    options.get(kind).push(`<option value="${esc(value)}">${esc(label)}</option>`);
    for (const wine of wines) {
      const row = bottleId(wine);
      if (!membership.has(row)) membership.set(row, new Set());
      membership.get(row).add(value);
    }
    return `?group=${encodeURIComponent(value)}#h-journal`;
  }
  function menu() {
    const labels = { style:'Highest rated styles', year:'Tastings by year', paired:'Me vs. Vivino' };
    return Object.entries(labels).map(([kind,label]) => options.has(kind) ?
      `<optgroup label="${label}">${options.get(kind).join('')}</optgroup>` : '').join('');
  }
  return { link, menu, forWine: w => [...(membership.get(bottleId(w)) || [])].join(' ') };
}

export function breakdown(wines, ranked, styles, tastings, groups) {
  function counts(fn) {
    const groups = new Map();
    wines.forEach(w => groups.set(fn(w), (groups.get(fn(w)) || 0) + 1));
    return [...groups].sort(([a,x],[b,y]) => y - x || a.localeCompare(b, 'en'));
  }
  function bar(url, title, caption, value) {
    return `<li><a href="${url}"><span class="n"><span>${esc(title)}</span><small>${esc(caption)}</small></span><i aria-hidden="true" style="--width:${fixed(20*value)}%"></i><b>${fixed(value)}</b></a></li>`;
  }
  const best = styles.slice(0,5).map(s => {
    const url = groups.link('style', s.id, s.grape + ' · ' + s.region, s.wines);
    return bar(url, s.grape, s.region + ' · ' + s.count, s.mine);
  });
  const yearly = new Map();
  for (const t of tastings) if (t.rating != null) {
    const year = t.date.slice(0,4);
    if (!yearly.has(year)) yearly.set(year, []);
    yearly.get(year).push(t);
  }
  const years = yearly.size < 2 ? [] : [...yearly].map(([y,rows]) =>
    bar(groups.link('year', y, y + ' tastings', rows), y, rows.length + (rows.length === 1 ? ' tasting' : ' tastings'), mean(rows,'rating')));
  return {
    COUNTRIES: rack(counts(w => w.country || 'Unknown')),
    TYPES: flight(counts(type).sort(([a],[b]) => Number(a === 'Unknown') - Number(b === 'Unknown')), wines),
    ...distribution(ranked),
    STYLES: best.length ? `<h3 id="h-styles">Highest rated styles</h3><ul class="bars wide" aria-labelledby="h-styles">${best.join('')}</ul><p class="note">My average out of five, with at least two wines per style. Select a style to see the wines.</p>` : '',
    YEARS: years.length ? `<h3>My ratings over time</h3><ul class="bars">${years.join('')}</ul><p class="note">Each year includes all my scored visits. The journal keeps repeat visits together under one wine.</p>` : ''
  };
}

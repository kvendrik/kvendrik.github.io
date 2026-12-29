// The journal stays readable without JavaScript, including undated Vivino ratings.
(() => {
  const get = id => document.getElementById(id);
  const list = get('bottles'), controls = get('controls'), more = get('more');
  const normal = s => s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/ß/g,'ss').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const collator = new Intl.Collator('en', { sensitivity:'base', numeric:true });
  const facets = ['type', 'country', 'region', 'grape'];
  const rows = [...list.children].map(node => {
    const data = node.dataset;
    const search = normal([data.name, data.type, data.country, data.region, data.grape, node.textContent].join(' '));
    return { node, ...data, search, groups:data.groups.split(' '), grape: data.grape.split(';') };
  });
  for (const field of facets) {
    const values = [...new Set(rows.flatMap(r => r[field]))].sort(collator.compare);
    for (const label of values) get(field).add(new Option(label,label));
  }
  const filters = [...facets, 'rating', 'group'];
  function inRange(value, filter) {
    if (!filter) return true;
    if (filter === 'none') return !value;
    const [min, max = 5] = filter.split('-').map(Number);
    return value !== '' && Number(value) >= min && Number(value) <= max;
  }
  const fields = ['q', 'sort', ...filters];
  const visible = 6;
  let expanded = false;
  let order = '', ordered = rows;
  // WebKit can lose :target when the URL is updated to reveal a hidden wine.
  function markCurrent() {
    const item = get(location.hash.slice(1));
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    if (item?.matches('.bottle')) item.setAttribute('aria-current', 'location');
  }
  function fromRack() {
    return get('country').value && ['4','4.5'].includes(get('rating').value) &&
      filters.filter(f => get(f).value).length === 2;
  }
  function filterLabel() {
    const active = filters.filter(f => get(f).value);
    const label = get('filter-label');
    const single = active.length === 1 && active[0] !== 'group' && !get('filters').open;
    const group = get('group').selectedOptions[0];
    const subset = get('subset');
    subset.hidden = !get('group').value && (!fromRack() || get('filters').open);
    subset.textContent = get('group').value ? group.parentElement.label + ' · ' + group.textContent :
      subset.hidden ? '' : get('country').value + ' · Rated ' + Number(get('rating').value).toFixed(1) + ' and up';
    label.textContent = single ? get(active[0]).selectedOptions[0].textContent :
      'Filters' + (active.length ? ' (' + active.length + ')' : '');
    label.parentNode.setAttribute('aria-label', single ? 'Filters, ' + label.textContent : label.textContent);
  }
  get('filters').addEventListener('toggle', filterLabel);
  function render() {
    const words = normal(get('q').value).split(' ');
    const rating = get('rating').value, group = get('group').value;
    const active = filters.filter(f => get(f).value);
    const sort = get('sort').value;
    if (order !== sort) {
      order = sort;
      ordered = [...rows];
      if (sort === 'score') ordered.sort((a,b) => Number(b.rating)-Number(a.rating));
      if (sort === 'name') ordered.sort((a,b) => collator.compare(a.name,b.name));
      list.append(...ordered.map(r => r.node));
    }
    const hits = ordered.filter(r =>
      words.every(word => r.search.includes(word)) &&
      facets.every(f => !get(f).value || (f === 'grape' ? r.grape.includes(get(f).value) : r[f] === get(f).value)) &&
      (!group || r.groups.includes(group)) && inRange(r.rating, rating));
    const shown = new Set(expanded ? hits : hits.slice(0,visible));
    for (const row of rows) row.node.hidden = !shown.has(row);
    filterLabel();
    get('result').textContent = hits.length === 0 ? 'No matching wines' :
      hits.length === rows.length ? rows.length + ' wines' : hits.length + ' of ' + rows.length + ' wines';
    get('clear').hidden = !active.length && !get('q').value && !sort;
    list.hidden = hits.length === 0;
    more.hidden = hits.length <= visible;
    more.textContent = expanded ? 'Show fewer' : 'Show all ' + hits.length + ' wines';
    more.setAttribute('aria-expanded', String(expanded));
  }
  function save(hash) {
    const url = new URL(location.href);
    for (const id of fields) {
      if (get(id).value) url.searchParams.set(id, get(id).value);
      else url.searchParams.delete(id);
    }
    if (expanded) url.searchParams.set('all','1');
    else url.searchParams.delete('all');
    if (hash !== undefined) url.hash = hash;
    history.replaceState(null,'',url);
    markCurrent();
  }
  function restore() {
    const params = new URLSearchParams(location.search);
    for (const id of fields) get(id).value = params.get(id) || '';
    origins(params.get('origins'));
    expanded = params.get('all') === '1';
    get('filters').open = !fromRack() && filters.filter(f => get(f).value).length > 1;
    render();
  }
  function search() {
    expanded = false;
    render();
    save('collection');
  }
  controls.hidden = false;
  controls.addEventListener('input', search);
  controls.addEventListener('submit', event => { event.preventDefault(); get('q').blur(); });
  get('clear').onclick = () => {
    controls.reset();
    search();
    get('filters').querySelector('summary').focus({preventScroll:true});
  };
  more.onclick = () => {
    expanded = !expanded;
    render();
    save('collection');
    if (expanded) {
      const next = list.querySelectorAll('li:not([hidden]) .entry')[visible];
      next.focus({preventScroll:true});
      next.scrollIntoView({block:'nearest'});
    } else get('collection').scrollIntoView();
  };
  function reveal() {
    markCurrent();
    const aliases = { 'all-wines': 'h-journal', tried: 'h-journal', producers: 'h-try' };
    const id = location.hash.slice(1);
    if (Object.hasOwn(aliases,id)) return get(aliases[id]).scrollIntoView();
    const item = get(id);
    if (!item) return;
    if (item.matches('.bottle')) {
      if (item.hidden) {
        controls.reset();
        expanded = true;
        render();
        save();
      }
      const details = item.querySelector('details');
      if (details) details.open = true;
      item.querySelector('.entry').focus({preventScroll:true});
      item.scrollIntoView({block:'start'});
    }
    if (item.matches('details.fold')) item.open = true;
  }
  const wishes = get('wishes'), wishButton = get('more-wishes');
  if (wishes && wishes.children.length > 12) {
    const extra = [...wishes.children].slice(12);
    function showWishes(open) {
      extra.forEach(item => { item.hidden = !open; });
      wishButton.textContent = open ? 'Show fewer' : 'Show all ' + wishes.children.length + ' wishes';
      wishButton.setAttribute('aria-expanded', String(open));
    }
    wishButton.hidden = false;
    showWishes(false);
    wishButton.onclick = () => {
      const open = extra[0].hidden;
      showWishes(open);
      if (open) {
        extra[0].tabIndex = -1;
        extra[0].focus({preventScroll:true});
        extra[0].scrollIntoView({block:'nearest'});
      } else get('h-try').scrollIntoView();
    };
  }
  // Country ranks and scale stay fixed so a change of threshold is easy to see.
  const switches = [...document.querySelectorAll('.switch button')];
  const racks = [...document.querySelectorAll('.rack a')].map(link => ({
    link, country:link.querySelector('span').textContent, marks:[...link.querySelectorAll('use')]
  }));
  function origins(min) {
    if (!switches.some(button => button.dataset.min === min)) min = '';
    for (const button of switches) button.setAttribute('aria-pressed', String(button.dataset.min === min));
    const counts = new Map();
    for (const wine of rows) {
      if (!min || Number(wine.rating) >= Number(min)) counts.set(wine.country, (counts.get(wine.country) || 0) + 1);
    }
    let total = 0;
    for (const { link, country, marks } of racks) {
      const n = counts.get(country) || 0;
      total += n;
      link.querySelector('b').textContent = n;
      marks.forEach((mark,i) => mark.classList.toggle('below', i >= n));
      link.setAttribute('aria-label', country + ', ' + n + ' of ' + marks.length + (marks.length === 1 ? ' wine' : ' wines'));
      if (n) {
        link.removeAttribute('aria-disabled');
        link.href = '?country=' + encodeURIComponent(country) + (min ? '&rating=' + min + '&origins=' + min : '') + '#h-journal';
      } else {
        link.removeAttribute('href');
        link.setAttribute('aria-disabled', 'true');
      }
    }
    get('origin-result').textContent = min ? total + ' of ' + rows.length : total + ' wines';
  }
  for (const button of switches) button.onclick = () => {
    const min = button.dataset.min;
    const url = new URL(location.href);
    if (min) url.searchParams.set('origins', min);
    else url.searchParams.delete('origins');
    url.hash = 'h-origins';
    history.replaceState(null, '', url);
    markCurrent();
    origins(min);
  };
  document.querySelector('.origin-controls').hidden = false;

  // A tap follows the link. Moving horizontally previews neighbouring columns.
  // Leave vertical scrolling, zooming and native link gestures to the browser.
  function inspect(selector, output, field) {
    const plot = document.querySelector(selector);
    const cells = [...plot.children];
    const hint = output.textContent;
    const pool = field === 'rating' ? rows.filter(r => r.rating) : rows;
    const data = new Map(cells.map(cell => {
      const label = cell.querySelector('span').textContent;
      const link = cell.querySelector('a');
      const filter = link && new URL(link.href).searchParams.get(field);
      const selection = !filter ? [] : pool.filter(r => field === 'rating' ? inRange(r.rating, filter) : r.type === filter);
      const n = selection.length;
      const rated = selection.filter(r => r.rating);
      const share = pool.length ? Math.round(100*n/pool.length) : 0;
      const average = rated.length ? Math.round((rated.reduce((sum,r) => sum + Number(r.rating),0)/rated.length + 1e-10)*100)/100 : null;
      const title = document.createElement('strong');
      title.textContent = label;
      const detail = ' · ' + n + (n === 1 ? ' wine' : ' wines') + ' · ' + share + '%' +
        (average == null ? '' : ' · Avg. ' + average.toFixed(2));
      link?.setAttribute('aria-label', label + detail.replace('Avg.', 'Average'));
      return [cell, {title, detail}];
    }));
    let active, start, dragged = false;
    function preview(cell) {
      if (active === cell) return;
      active?.classList.remove('inspect');
      active = cell;
      if (!cell) { output.textContent = hint; return; }
      const {title, detail} = data.get(cell);
      cell.classList.add('inspect');
      output.replaceChildren(title, detail);
    }
    const links = [...plot.querySelectorAll('a')];
    for (const link of links) {
      link.addEventListener('focus', () => preview(link.parentElement));
      link.addEventListener('blur', () => preview(null));
      link.addEventListener('keydown', e => {
        if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
        e.preventDefault();
        const i = links.indexOf(link) + (e.key === 'ArrowLeft' ? -1 : 1);
        links[e.key === 'Home' ? 0 : e.key === 'End' ? links.length-1 : Math.max(0, Math.min(links.length-1,i))].focus();
      });
      link.addEventListener('dragstart', e => e.preventDefault());
    }
    plot.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      start = { id:e.pointerId, x:e.clientX, y:e.clientY };
      dragged = false;
      preview(e.target.closest('li'));
    });
    plot.addEventListener('pointermove', e => {
      if (!start) {
        if (e.pointerType === 'mouse') preview(e.target.closest('li'));
        return;
      }
      if (start.id !== e.pointerId) return;
      const dx = Math.abs(e.clientX-start.x);
      if (!dragged) {
        if (dx < 6 || dx < Math.abs(e.clientY-start.y)) return;
        plot.setPointerCapture(e.pointerId);
        plot.classList.add('scrubbing');
        dragged = true;
      }
      const rect = plot.getBoundingClientRect();
      const x = Math.max(rect.left+1, Math.min(rect.right-1,e.clientX));
      const y = Math.max(rect.top+1, Math.min(rect.bottom-1,e.clientY));
      const target = document.elementFromPoint(x,y)?.closest('li');
      if (cells.includes(target)) preview(target);
    });
    function end() {
      start = null;
      plot.classList.remove('scrubbing');
    }
    plot.addEventListener('pointerup', end);
    plot.addEventListener('lostpointercapture', e => { if (e.target === plot) end(); });
    plot.addEventListener('pointercancel', () => { end(); preview(null); });
    plot.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !(start && dragged)) { end(); preview(null); } });
    plot.addEventListener('click', e => {
      if (dragged && e.detail) e.preventDefault();
      else preview(null);
      dragged = false;
    }, true);
    document.addEventListener('pointerdown', e => { if (!plot.contains(e.target)) preview(null); });
  }
  inspect('.flight', get('type-readout'), 'type');
  inspect('.distribution', get('score-readout'), 'rating');

  // Keep the chart and journal in the same document. Back returns to the chart.
  for (const link of document.querySelectorAll('#stats a')) {
    link.addEventListener('click', event => {
      if (!link.hasAttribute('href') || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.pushState(null, '', link.href);
      markCurrent();
      restore();
      get('h-journal').focus({preventScroll:true});
      get('h-journal').scrollIntoView();
    });
  }
  // An incoming anchor can point to any bottle, even outside the first six.
  restore();
  reveal();
  window.addEventListener('hashchange', reveal);
  window.addEventListener('popstate', () => { restore(); reveal(); });
  for (const summary of list.querySelectorAll('summary')) {
    summary.addEventListener('click', () => save(summary.parentElement.open ? 'collection' : summary.closest('li').id));
  }
  for (const link of document.querySelectorAll('a[href^="#wine-"]')) {
    link.addEventListener('click', () => { if (location.hash === link.hash) reveal(); });
  }
  for (const button of document.querySelectorAll('[data-copy]')) {
    const url = get(button.dataset.copy).href;
    button.hidden = false;
    let timer;
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(url);
        button.textContent = 'Copied';
        clearTimeout(timer);
        timer = setTimeout(() => { button.textContent = 'Copy URL'; }, 1800);
      } catch {
        const input = button.closest('article').querySelector('input');
        input.value = url;
        input.hidden = false;
        input.focus();
        input.select();
      }
    };
  }
})();

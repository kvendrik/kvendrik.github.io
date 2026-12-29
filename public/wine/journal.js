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
    return { node, ...data, search, grape: data.grape.split(';') };
  });
  for (const field of facets) {
    const values = [...new Set(rows.flatMap(r => r[field]))].sort(collator.compare);
    for (const label of values) get(field).add(new Option(label,label));
  }
  const filters = [...facets, 'rating'];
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
  function filterLabel() {
    const active = filters.filter(f => get(f).value);
    const label = get('filter-label');
    const single = active.length === 1 && !get('filters').open;
    label.textContent = single ? get(active[0]).selectedOptions[0].textContent :
      'Filters' + (active.length ? ' (' + active.length + ')' : '');
    label.parentNode.setAttribute('aria-label', single ? 'Filters, ' + label.textContent : label.textContent);
  }
  get('filters').addEventListener('toggle', filterLabel);
  function render() {
    const words = normal(get('q').value).split(' ');
    const rating = get('rating').value;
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
      (!rating || (rating === 'none' ? !r.rating : r.rating && Number(r.rating) >= Number(rating))));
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
    expanded = params.get('all') === '1';
    get('filters').open = filters.filter(f => get(f).value).length > 1;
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
  // Keep the chart and journal in the same document. Back returns to the chart.
  for (const link of document.querySelectorAll('.flight a, .rack a')) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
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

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

  // Give the chart one persistent selection. Only the explicit link opens the journal.
  const readout = get('type-readout'), viewWines = get('view-wines');
  const glasses = [...document.querySelectorAll('.flight a')].map(link => {
    const button = document.createElement('button');
    const label = link.querySelector('span').textContent;
    const count = Number(link.querySelector('b').textContent);
    button.type = 'button';
    button.setAttribute('aria-label', label + ', ' + count + (count === 1 ? ' wine' : ' wines'));
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-controls', 'type-readout');
    button.append(...link.childNodes);
    link.replaceWith(button);
    return { button, label, count, href:link.href, detail:link.dataset.detail };
  });
  function selectGlass(glass) {
    for (const {button} of glasses) button.setAttribute('aria-pressed', String(button === glass.button));
    const {label, count, detail, href} = glass;
    const title = document.createElement('strong');
    title.textContent = label + ' · ' + count + (count === 1 ? ' wine' : ' wines');
    readout.replaceChildren(title, detail);
    viewWines.href = href;
    viewWines.hidden = false;
  }
  function moveBetween(items, index, event) {
    const moves = { ArrowLeft:index-1, ArrowRight:index+1, Home:0, End:items.length-1 };
    if (!Object.hasOwn(moves,event.key) || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    return items[Math.max(0, Math.min(items.length-1, moves[event.key]))];
  }
  glasses.forEach((glass, i) => {
    glass.button.onclick = () => selectGlass(glass);
    glass.button.onkeydown = event => {
      const next = moveBetween(glasses, i, event);
      if (next) {
        next.button.focus({preventScroll:true});
        selectGlass(next);
      }
    };
  });

  // Rating ranges are ordinary journal links. Preview them on hover or keyboard focus.
  const scores = get('score-readout'), hint = scores.textContent;
  const ranges = [...document.querySelectorAll('.distribution a')];
  ranges.forEach((link, index) => {
    const label = link.querySelector('span').textContent;
    const show = () => {
      const title = document.createElement('strong');
      title.textContent = label;
      link.parentElement.classList.add('inspect');
      scores.replaceChildren(title, link.dataset.detail);
    };
    const clear = () => {
      link.parentElement.classList.remove('inspect');
      scores.textContent = hint;
    };
    link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(); });
    link.addEventListener('pointerleave', clear);
    link.addEventListener('focus', show);
    link.addEventListener('blur', clear);
    link.addEventListener('keydown', e => moveBetween(ranges, index, e)?.focus());
  });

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

  // Keep the video out of the initial page load. A normal download also works
  // on browsers without file sharing or when a share sheet is unavailable.
  const video = get('share-video');
  if (video && navigator.share && navigator.canShare?.({files:[new File([''],video.download,{type:'video/mp4'})]})) {
    let file, busy = false;
    video.textContent = 'Share video';
    video.onclick = async event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (busy) return;
      busy = true;
      try {
        if (!file) {
          video.textContent = 'Loading…';
          const response = await fetch(video.href);
          if (!response.ok) throw Error('Video unavailable');
          file = new File([await response.blob()],video.download,{type:'video/mp4'});
        }
        if (navigator.userActivation && !navigator.userActivation.isActive) {
          video.textContent = 'Tap to share';
          return;
        }
        video.textContent = 'Share video';
        await navigator.share({ files:[file], text:'https://kvendrik.com/wine/' });
      } catch (error) {
        if (error.name !== 'AbortError') {
          video.textContent = 'Save video';
          video.onclick = null;
        }
      } finally {
        busy = false;
      }
    };
  }
})();

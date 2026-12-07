const pages = Array.from(document.querySelectorAll('main .page'));
const previous = document.getElementById('previous');
const next = document.getElementById('next');
const count = document.getElementById('count');
const contents = document.getElementById('contents');
const sources = document.getElementById('sources');
let index = 0;

function showPage(moveFocus) {
  const name = location.hash.slice(1);
  const target = pages.findIndex(page => page.id === name);
  if (target >= 0 || !name) index = Math.max(0, target);
  pages.forEach((page, i) => { page.hidden = index !== i; });
  previous.href = '#' + pages[Math.max(0, index - 1)].id;
  previous.setAttribute('aria-disabled', String(index === 0));
  previous.tabIndex = index === 0 ? -1 : 0;
  next.href = '#' + pages[(index + 1) % pages.length].id;
  next.innerHTML = index === pages.length - 1 ? 'Read again <span aria-hidden="true">↺</span>' : 'Next <span aria-hidden="true">→</span>';
  count.textContent = index === 0 ? 'Cover' : index + ' of ' + (pages.length - 1);
  if (name === 'sources') {
    sources.open = true;
    sources.scrollIntoView({block: 'start'});
    if (moveFocus) sources.querySelector('summary').focus({preventScroll: true});
  } else {
    sources.open = false;
    if (moveFocus) pages[index].querySelector('h1,h2').focus({preventScroll: true});
    window.scrollTo(0, 0);
  }
  const image = pages[Math.min(index + 1, pages.length - 1)].querySelector('img');
  if (image) image.loading = 'eager';
}

document.documentElement.classList.add('bound');
showPage(false);
window.addEventListener('hashchange', () => showPage(true));
document.getElementById('contents-button').addEventListener('click', () => contents.showModal());
contents.addEventListener('click', event => {
  if (event.target.closest('a')) contents.close();
});
document.querySelector('.topnav a').addEventListener('click', () => { sources.open = true; });
document.addEventListener('keydown', event => {
  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || contents.open || sources.contains(document.activeElement)) return;
  const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
  if (!delta || index + delta < 0 || index + delta >= pages.length) return;
  event.preventDefault();
  location.hash = pages[index + delta].id;
});

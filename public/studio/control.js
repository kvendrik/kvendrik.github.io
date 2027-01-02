import { icon } from './icons.js?v=5';

const $ = (id) => document.getElementById(id);

// A page of a game can let a person take over from the take it is showing: shoot
// instead of watching the shot. It says so in window.studio.control (see llms.txt).
// The button stands at the end of the play bar. While the person plays, the play
// bar makes room for one line of help, a fresh start and the way back.
export function offerControl(label, signal, run) {
  const take = $('take');
  take.innerHTML = icon('control');
  take.append(label);
  take.hidden = false;
  take.onclick = run;
  signal.addEventListener('abort', () => (take.hidden = true), { once: true });
}

export function connectControl({ piece, signal, focus, notify, before, after }) {
  const { control } = piece;
  const bar = $('control'),
    wasFocused = document.body.classList.contains('focus');
  let busy = false;
  function reflect() {
    const on = !!control.on;
    bar.hidden = !on;
    $('transport').hidden = on;
    document.body.classList.toggle('playing', on);
    $('controlHint').textContent = control.hint ?? '';
  }
  async function act(what) {
    if (busy) return;
    busy = true;
    for (const b of [$('take'), $('controlAgain'), $('controlStop')]) b.disabled = true;
    try {
      await what();
    } catch (error) {
      console.error(error);
      notify('This could not be handed over.');
    }
    busy = false;
    for (const b of [$('take'), $('controlAgain'), $('controlStop')]) b.disabled = false;
    if (!signal.aborted) reflect();
  }
  const start = () =>
    act(async () => {
      before();
      focus(true);
      await control.run(true);
    });
  offerControl(control.label ?? 'Try it yourself', signal, start);
  $('controlAgain').onclick = () => act(() => control.run(true));
  $('controlStop').onclick = () =>
    act(async () => {
      await control.run(false);
      focus(wasFocused);
      after();
    });
  signal.addEventListener('abort', () => {
    bar.hidden = true;
    document.body.classList.remove('playing');
  }, { once: true });
  return { start, reflect };
}

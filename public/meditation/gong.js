import { clockText } from './clock.js';

const intervals = [30,...Array.from({length:180},(_,i) => (i+1)*60)];
const label = seconds => seconds === 30 ? '30 sec' : (seconds/60)+' min';

export function gongPlan(mode, interval, target, elapsed) {
  if (mode === 'off') return 'The timer will run silently.';
  if (elapsed >= target) return 'The gong stays silent during overtime.';
  const first = (Math.floor(elapsed / interval)+1)*interval;
  if (mode !== 'interval' || first >= target) {
    return 'One gong at the end (' + clockText(target) + ').';
  }
  const count = Math.ceil((target-first)/interval);
  if (count <= 3) {
    const cues = Array.from({length:count}, (_,i) => clockText(first+i*interval));
    return 'Gong at '+cues.join(', ')+' and at the end ('+clockText(target)+').';
  }
  return 'Next at '+clockText(first)+', then every '+label(interval)+'. Final gong at '+clockText(target)+'.';
}

export function configureGong({read,save,audio,getSession,open}) {
  const $ = id => document.getElementById(id);
  const clicks = $('tick'), picker = $('frequency'), trigger = $('audioButton');
  const modes = Array.from($('gongModes').querySelectorAll('input'));
  let mode = read('gong');
  if (mode !== 'off' && mode !== 'interval') mode = 'end';
  let seconds = Number(read('interval'));
  if (!intervals.includes(seconds)) seconds = 300;
  clicks.checked = read('clicks') !== 'off';
  clicks.onchange = () => {
    save('clicks', clicks.checked ? 'on' : 'off');
    if (clicks.checked) { audio.unlock(); audio.tap(true,false,true) }
  };
  for (const n of intervals) picker.add(new Option(label(n), n));
  function refresh() {
    for (const input of modes) input.checked = input.value === mode;
    picker.value = seconds;
    $('repeat').hidden = mode !== 'interval';
    $('less').disabled = seconds === intervals[0];
    $('more').disabled = seconds === intervals.at(-1);
    const session = getSession();
    $('ringPlan').textContent = gongPlan(mode, seconds, session.target, session.active/1000);
    trigger.classList.toggle('muted',mode === 'off');
    const cue = mode === 'interval' ? 'every '+label(seconds)+' and at the end' : mode === 'end' ? 'end only' : 'off';
    trigger.setAttribute('aria-label','Gong and sound, '+cue);
  }
  function select(index) {
    const next = intervals[index];
    if (!next) return;
    seconds = next;
    save('interval',seconds);
    refresh();
  }
  picker.onchange = () => select(picker.selectedIndex);
  $('less').onclick = () => select(picker.selectedIndex-1);
  $('more').onclick = () => select(picker.selectedIndex+1);
  for (const input of modes) input.onchange = () => {
    mode = input.value;
    save('gong',mode);
    if (mode === 'off') audio.silence();
    refresh();
  };
  function previewing(yes) {
    $('preview').classList.toggle('playing',yes);
    $('listenLabel').textContent = yes ? 'Stop gong' : 'Test gong';
  }
  function stop() {
    audio.stopPreview();
    previewing(false);
  }
  $('preview').onclick = () => {
    if ($('preview').classList.contains('playing')) return stop();
    $('audioError').hidden = true;
    audio.silence();
    previewing(true);
    audio.previewGong(() => previewing(false));
  };
  $('sound').addEventListener('close',stop);
  trigger.onclick = () => {
    refresh();
    $('audioError').hidden = true;
    open();
  };
  refresh();
  return {
    get enabled() { return mode !== 'off' },
    get intervalMs() { return mode === 'interval' ? seconds*1000 : 0 }
  };
}

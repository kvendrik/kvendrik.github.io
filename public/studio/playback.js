import { icon } from './icons.js?v=1';

const $ = (id) => document.getElementById(id);
const clock = (s) => {
  const ticks = Math.round(s * 10);
  return Math.floor(ticks / 600) + ':' + ((ticks % 600) / 10).toFixed(1).padStart(4, '0');
};

// Audio uses the media clock. Animation playback uses elapsed wall time and re-cues
// attached audio on each start, seek or loop, including after a backgrounded tab.
export function transport({ viewer, audio, wave, resolve, signal, notify }) {
  const seek = $('seek'),
    play = $('play'),
    loop = $('loop'),
    rate = $('rate'),
    select = $('track');
  const tracks = viewer?.tracks ?? [{ duration: audio.duration }];
  let current = tracks[0],
    media = audio,
    time = 0,
    last,
    frame,
    playing = false;
  select.replaceChildren(...tracks.map((t, i) => new Option(t.label, i)));
  select.hidden = !viewer;
  select.disabled = tracks.length === 1;
  rate.value = '1';
  loop.innerHTML = icon('loop');
  loop.setAttribute('aria-pressed', String(!!viewer));
  loop.onclick = () => loop.setAttribute('aria-pressed', String(!looping()));
  const looping = () => loop.getAttribute('aria-pressed') === 'true';
  function paint() {
    seek.value = time / current.duration;
    $('elapsed').textContent = clock(time);
    seek.setAttribute('aria-valuetext', clock(time) + ' of ' + clock(current.duration));
    const progress = seek.value * 100 + '%';
    seek.style.setProperty('--pos', progress);
    wave?.style.setProperty('--pos', progress);
    viewer?.seek(current, time);
  }
  function toggle(on) {
    playing = on;
    play.innerHTML = icon(on ? 'pause' : 'play');
    play.title = on ? 'Pause' : 'Play';
    play.setAttribute('aria-label', play.title);
    cancelAnimationFrame(frame);
    if (!on) return media?.pause();
    if (time >= current.duration) time = 0;
    sync();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    if (!media) return;
    media.currentTime = time;
    media.playbackRate = Number(rate.value);
    if (playing && (!media.duration || time < media.duration)) {
      media.play().catch((error) => {
        if (error.name === 'AbortError' || signal.aborted) return;
        notify('Unable to play this sound');
        if (audio) toggle(false);
      });
    }
  }
  function tick(now) {
    time = audio ? audio.currentTime : time + (Math.max(0, now - last) * Number(rate.value)) / 1000;
    last = now;
    if (time >= current.duration || audio?.ended) {
      time = looping() ? 0 : current.duration;
      if (looping()) sync();
      else toggle(false);
    }
    paint();
    if (playing) frame = requestAnimationFrame(tick);
  }
  select.onchange = () => {
    toggle(false);
    current = tracks[select.selectedIndex];
    media = audio ?? (current.sound ? new Audio(resolve(current.sound).src) : null);
    $('duration').textContent = clock(current.duration);
    time = 0;
    paint();
  };
  if (viewer && tracks.length > 1) select.selectedIndex = 1;
  select.onchange();
  play.onclick = () => toggle(!playing);
  rate.onchange = () => {
    if (media) media.playbackRate = Number(rate.value);
  };
  seek.oninput = () => {
    time = Number(seek.value) * current.duration;
    sync();
    paint();
  };
  if (wave) {
    const scrub = (e) => {
      const bounds = wave.getBoundingClientRect();
      seek.value = (e.clientX - bounds.left) / bounds.width;
      seek.oninput();
    };
    wave.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      wave.setPointerCapture(e.pointerId);
      scrub(e);
    };
    wave.onpointermove = (e) => {
      if (wave.hasPointerCapture(e.pointerId)) scrub(e);
    };
  }
  $('transport').hidden = false;
  const control = {
    viewer, audio,
    get duration() { return current.duration; },
    get track() { return current.label ?? ''; },
    get time() { return audio?.currentTime ?? time; },
    get playing() { return playing; },
    play: toggle,
    seek(value) {
      time = Math.min(current.duration, Math.max(0, value));
      sync();
      paint();
    },
    select(label) {
      const index = tracks.findIndex((t) => t.label === label);
      if (index >= 0 && current !== tracks[index]) {
        select.selectedIndex = index;
        select.onchange();
      }
    },
  };
  signal.addEventListener(
    'abort',
    () => {
      toggle(false);
      play.onclick = rate.onchange = select.onchange = seek.oninput = loop.onclick = null;
      $('transport').hidden = true;
    },
    { once: true },
  );
  return control;
}

export async function waveform(wave, src, signal) {
  // Native playback still works when the browser can't decode peaks.
  const response = await fetch(src, { signal });
  if (!response.ok || Number(response.headers.get('content-length')) > 16 * 1024 * 1024) return;
  const bytes = await response.arrayBuffer();
  const buffer = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(bytes);
  if (signal.aborted) return;
  const samples = buffer.getChannelData(0);
  const count = 280,
    step = Math.ceil(samples.length / count);
  const peaks = Array.from({ length: count }, (_, i) => {
    let peak = 0;
    for (let j = step * i; j < Math.min(samples.length, step * (i + 1)); j++) {
      peak = Math.max(peak, Math.abs(samples[j]));
    }
    return peak;
  });
  const max = Math.max(0.001, ...peaks);
  const canvas = document.createElement('canvas');
  canvas.width = count * 5;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  peaks.forEach((v, i) => {
    const h = Math.max(2, 158 * Math.sqrt(v / max));
    ctx.fillRect(i * 5, 160 - h, 3, 2 * h);
  });
  wave.style.setProperty('--wave', 'url(' + canvas.toDataURL() + ')');
}

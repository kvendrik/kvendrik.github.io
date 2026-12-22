// Words on the image: title, captions, the four truths, hints, pause, end.
import { sources } from './sources.js';
const $ = (s) => document.querySelector(s),
  touch = matchMedia('(pointer:coarse)').matches;
const HINT = {
  walk: {
    mouse: 'Hold the mouse button to walk. Move the mouse to look.',
    touch: 'Touch and hold to walk. Drag to look.',
    keys: 'Hold W or Space to walk. Arrow keys look.',
    pad: 'Left stick walks. Right stick looks.',
  },
  leaf: { mouse: 'Hold', touch: 'Touch and hold', keys: 'Hold Space', pad: 'Hold A' },
  feed: {
    mouse: 'Click to feed the fire',
    touch: 'Tap to feed the fire',
    keys: 'Space feeds the fire',
    pad: 'A feeds the fire',
  },
  earth: {
    mouse: 'Hold to touch the earth',
    touch: 'Hold to touch the earth',
    keys: 'Hold Space to touch the earth',
    pad: 'Hold A to touch the earth',
  },
  breathe: {
    mouse: 'Hold to breathe in. Let go to breathe out.',
    touch: 'Hold to breathe in. Let go to breathe out.',
    keys: 'Hold Space to breathe in. Let go to breathe out.',
    pad: 'Hold A to breathe in. Let go to breathe out.',
  },
};
export class UI {
  constructor(input) {
    this.input = input;
    this.hk = null;
    this.dim = 0;
    const c = $('#ring .f');
    this.arc = 2 * Math.PI * 27;
    c.style.strokeDasharray = this.arc;
    this.ringF = c;
    this.ringEl = $('#ring');
    document.body.classList.toggle('touch', touch);
    $('#credits').innerHTML = `<article><button class="x">Close</button>${sources}</article>`;
    $('#credits .x').onclick = () => this.credits(false);
    document.querySelectorAll('.src').forEach((b) => (b.onclick = () => this.credits(true)));
    addEventListener(
      'keydown',
      (e) => {
        if (e.code == 'Escape' && $('#credits').classList.contains('on')) {
          e.stopImmediatePropagation();
          this.credits(false);
        }
      },
      true,
    );
  }
  lay(id, b) {
    $(id).classList.toggle('on', b);
    $(id).inert = !b;
    document.body.classList.toggle(
      'over',
      $('#pause').classList.contains('on') || $('#credits').classList.contains('on'),
    );
  }
  credits(b) {
    this.back ||= null;
    if (b) this.back = document.activeElement;
    this.lay('#credits', b);
    if (b) $('#credits .x').focus({ preventScroll: true });
    else this.back?.focus?.({ preventScroll: true });
  }
  load(p) {
    $('#begin i').style.setProperty('--p', p);
  }
  ready() {
    const b = $('#begin');
    b.disabled = false;
    b.classList.add('go');
    b.querySelector('span').textContent = 'Begin';
    $('#chapters').hidden = false;
  }
  title(b) {
    this.lay('#title', b);
  }
  end(b) {
    this.lay('#end', b);
    if (b) setTimeout(() => $('#replay').focus({ preventScroll: true }), 900);
  }
  pause(b, settings) {
    $('#ptitle').textContent = settings ? 'Settings' : 'Paused';
    $('#resume span').textContent = settings ? 'Done' : 'Continue';
    $('#again').parentElement.hidden = !!settings;
    this.lay('#pause', b);
    if (b) $('#resume').focus({ preventScroll: true });
  }

  put(el, html, secs) {
    // fade one text out and the next in
    const now = el.innerHTML ? 1500 : 30;
    clearTimeout(el.a);
    clearTimeout(el.b);
    clearTimeout(el.c);
    el.querySelectorAll('.w').forEach((w) => {
      w.style.transitionDelay = '0s';
      w.classList.remove('on');
    });
    el.a = setTimeout(() => {
      el.innerHTML = html || '';
      if (!html) return;
      void el.offsetWidth;
      el.b = setTimeout(() => el.querySelectorAll('.w').forEach((w) => w.classList.add('on')), 40);
      if (secs) el.c = setTimeout(() => this.put(el, ''), secs * 1000);
    }, now);
  }
  // a little darkness under the words, only while there are words: the game eases the picture toward this.dim
  shade(secs, k = 1) {
    clearTimeout(this.sh);
    this.dim = secs ? k : 0;
    if (secs)
      this.sh = setTimeout(
        () => {
          this.dim = 0;
        },
        secs * 1000 + 700,
      );
  }
  say(s, secs = 5) {
    if (s) this.shade(secs, 0.45);
    this.put($('#say'), s && `<div class="w">${s}</div>`, secs);
  }
  truth(word, line, secs = 8.5) {
    this.say('');
    this.hint(null);
    this.shade(secs);
    this.put($('#truth'), word && `<b class="w">${word}</b><span class="w">${line}</span>`, secs);
  }
  factor(s, secs = 4) {
    this.shade(secs, 0.4);
    this.put($('#factor'), s && `<div class="w">${s}</div>`, secs);
  }
  hint(k) {
    if (k == this.hk) return;
    this.hk = k;
    const el = $('#hint');
    this.put(el, k ? `<span class="w">${this.words(k)}</span>` : '');
  }
  words(k) {
    const h = HINT[k];
    return h ? h[this.input.lastKind] || h.mouse : k;
  }
  ring(v) {
    const b = v != null;
    if (b != this.rv) {
      this.rv = b;
      this.ringEl.classList.toggle('on', b);
    }
    if (b) this.ringF.style.strokeDashoffset = this.arc * (1 - v);
  }
  breath(v) {
    const b = v != null;
    if (b != this.bv) {
      this.bv = b;
      this.ringEl.classList.toggle('on', b);
    }
    if (b) {
      this.ringF.style.strokeDashoffset = 0;
      this.ringF.style.transform = `scale(${0.34 + 0.66 * v})`;
    } else this.ringF.style.transform = '';
  }
  whisper(s, x, y) {
    const e = document.createElement('span');
    e.textContent = s;
    e.style.left = x + '%';
    e.style.top = y + '%';
    $('#whis').append(e);
    setTimeout(() => e.remove(), 6200);
  }
  clear() {
    this.shade(0);
    for (const id of ['#say', '#truth', '#factor']) this.put($(id), '');
    this.hint(null);
    this.ring(null);
    this.breath(null);
    $('#whis').textContent = '';
  }
}

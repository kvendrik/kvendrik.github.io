// The scale has closer stops for short sits, then one notch per half minute.
export const lengths = [5, 15, 30, 45, ...Array.from({ length: 359 }, (_, i) => 60 + i * 30)];
export const maxIndex = lengths.length - 1;
export const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
export function clockText(sec, over = false) {
  const pad = n => String(n).padStart(2, '0');
  return (over ? '+' : '') + pad(Math.floor(sec / 60)) + ':' + pad(sec % 60);
}
export function duration(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return [m && (m + (m === 1 ? ' minute' : ' minutes')), s && (s + (s === 1 ? ' second' : ' seconds'))].filter(Boolean).join(' ') || '0 seconds';
}

// A session is always measured against a timestamp. Throttling of the view
// (or a sleeping device) therefore can't accumulate interval drift.
export class Session {
  constructor(target) {
    this.target = target;
    this.mode = 'ready';
    this.active = 0;
    this.started = null;
    this.stopped = null;
    this.rang = false;
    this.logged = 0;
    this.pendingLog = null;
  }
  static restore(data, now) {
    if (!data || !['running','paused'].includes(data.mode) || !lengths.includes(data.target) ||
        !Number.isSafeInteger(data.active) || data.active < 0) return null;
    const time = data.mode === 'running' ? data.started : data.stopped;
    if (!Number.isSafeInteger(time) || time > now || time < 0) return null;
    const saved = new Session(data.target);
    saved.active = data.active;
    if (Number.isSafeInteger(data.logged) && data.logged > 0 && data.logged*1000 <= data.active) {
      saved.logged = data.logged;
    }
    const last = data.pendingLog;
    if (last && Number.isSafeInteger(last.seconds) && last.seconds > 0 &&
        (last.seconds+saved.logged)*1000 <= data.active &&
        Number.isSafeInteger(last.end) && last.end > 0 && last.end <= time) {
      saved.pendingLog = {seconds:last.seconds, end:last.end};
    }
    if (data.mode === 'running') saved.start(time);
    else {
      saved.mode = 'paused';
      saved.stopped = time;
    }
    saved.rang = saved.remaining(now) <= 0;
    return saved;
  }
  elapsed(now) {
    return this.active + (this.started === null ? 0 : Math.max(0, now - this.started));
  }
  start(now) {
    if (this.mode === 'running') return;
    this.mode = 'running';
    this.started = now;
  }
  pause(now) {
    if (this.mode !== 'running') return;
    this.active = this.elapsed(now);
    this.stopped = now;
    this.started = null;
    this.mode = 'paused';
  }
  setTarget(sec, now) {
    this.target = sec;
    if (this.remaining(now) > 0) this.rang = false;
  }
  remaining(now) { return this.target * 1000 - this.elapsed(now) }
  frame(now) {
    const ms = this.remaining(now), over = ms <= 0;
    const sec = Math.abs(Math.ceil(ms / 1000));
    const ring = over && !this.rang && this.mode === 'running';
    if (ring) this.rang = true;
    return { sec, over, ring, remaining: ms };
  }
  health() {
    // One contiguous sample ending at the last pause, with all break time removed.
    // Keep an unconfirmed export stable across resumes and app switches.
    const seconds = this.pendingLog?.seconds ?? Math.floor(this.active / 1000) - this.logged;
    if (!seconds || this.mode !== 'paused') return null;
    const end = this.pendingLog?.end ?? Math.floor(this.stopped / 1000) * 1000;
    const start = end - seconds * 1000;
    const iso = n => new Date(n).toISOString().replace('.000Z', 'Z');
    const text = encodeURIComponent(iso(start) + '\n' + iso(end));
    return { seconds, start, end, url: 'shortcuts://run-shortcut?name=Log%20Meditation&input=text&text=' + text };
  }
}

// Studio M5: the voice lines' queue (LEVELS.md "Voice lines"), so two lines never sound over each other: Portal 2's
// scene rules, per line in the voice table (voice.data.ts): `queue` (wait for the sounding line to end, at most
// `queueTimeout` s, else dropped), `skipIfBusy` (dropped at once over another), `interruptAfter` (queued this long, it
// stops the sounding line and is said), neither queue nor skip: said over it. A line the game's own code says (the
// opening's, the marvel, the finding) is `heard` as it starts: it counts as sounding, so a trigger's line waits for it.
// Pure: the clock and the playing are given (moments.ts gives the game's; test/sound.ts a clock of its own).
import type { VoiceLine } from "./voice.data";

export type QueueClock = { now: () => number; after: (s: number, f: () => void) => unknown };
export type SayOpts = { gain?: number; wet?: number; duckFor?: number };
export type Sounding = { id: string; from: number; until: number; stop?: () => void };
export type QueueEvent = { t: number; id: string; what: "said" | "queued" | "skipped" | "dropped" | "interrupted" | "heard" | "unknown"; by?: string };
export type Caption = { id: string; text: string; words: [string, number, number][]; at: number; duration: number };

export class VoiceQueue {
  sounding: Sounding | null = null;
  waiting: { id: string; opts: Required<SayOpts>; since: number }[] = [];
  log: QueueEvent[] = [];
  captions = new Set<(c: Caption) => void>();
  constructor(
    private clock: QueueClock,
    private lines: () => Record<string, VoiceLine>,
    // plays a line now; may give back a way to stop it (when it has started)
    private play: (id: string, line: VoiceLine, opts: Required<SayOpts>) => { stop?: () => void } | void
  ) {}
  private note(id: string, what: QueueEvent["what"], by?: string) {
    this.log.push({ t: this.clock.now(), id, what, ...(by ? { by } : {}) });
    if (this.log.length > 200) this.log.shift();
  }
  busy(now = this.clock.now()) {
    return !!this.sounding && now < this.sounding.until - 1e-9;
  }
  // The options a `say` plays with: the trigger's own, else the line's.
  optsOf(id: string, over: SayOpts = {}): Required<SayOpts> | null {
    const l = this.lines()[id];
    if (!l) return null;
    return { gain: over.gain ?? l.gain, wet: over.wet ?? l.wet, duckFor: over.duckFor ?? l.duckFor };
  }
  say(id: string, over: SayOpts = {}): QueueEvent["what"] {
    const line = this.lines()[id];
    const opts = this.optsOf(id, over);
    if (!line || !opts) return this.note(id, "unknown"), "unknown";
    const now = this.clock.now();
    if (!this.busy(now)) return this.start(id, line, opts), "said";
    if (line.skipIfBusy) return this.note(id, "skipped", this.sounding!.id), "skipped";
    if (!line.queue) return this.start(id, line, opts), "said";
    const w = { id, opts, since: now };
    this.waiting.push(w);
    this.note(id, "queued", this.sounding!.id);
    if (line.interruptAfter !== undefined)
      this.clock.after(line.interruptAfter, () => {
        if (!this.waiting.includes(w) || !this.busy()) return;
        const was = this.sounding!;
        was.stop?.();
        this.note(was.id, "interrupted", id);
        this.waiting.splice(this.waiting.indexOf(w), 1);
        this.sounding = null;
        this.start(id, line, opts);
      });
    return "queued";
  }
  private start(id: string, line: VoiceLine, opts: Required<SayOpts>) {
    const now = this.clock.now();
    const s: Sounding = { id, from: now, until: now + line.duration };
    this.sounding = s;
    this.note(id, "said");
    const h = this.play(id, line, opts);
    if (h) Object.defineProperty(s, "stop", { get: () => h.stop, enumerable: true });
    this.caption(id, line, now);
    this.clock.after(line.duration, () => this.ended(s));
  }
  // A line the game's own code said (not through the queue): sounding for `duration` s from now.
  heard(id: string, duration: number, stop?: () => void) {
    const now = this.clock.now();
    const s: Sounding = { id, from: now, until: Math.max(now + duration, this.busy(now) ? this.sounding!.until : 0), stop };
    this.sounding = s;
    this.note(id, "heard");
    const line = this.lines()[id];
    if (line) this.caption(id, line, now, duration);
    this.clock.after(s.until - now, () => this.ended(s));
  }
  private ended(s: Sounding) {
    if (this.sounding !== s) return;
    this.sounding = null;
    const now = this.clock.now();
    while (this.waiting.length) {
      const w = this.waiting.shift()!;
      const line = this.lines()[w.id];
      if (!line || now - w.since > line.queueTimeout + 1e-9) {
        this.note(w.id, "dropped");
        continue;
      }
      this.start(w.id, line, w.opts);
      break;
    }
  }
  private caption(id: string, line: VoiceLine, at: number, duration = line.duration) {
    const c: Caption = { id, text: line.transcript, words: line.words, at, duration };
    for (const f of this.captions) f(c);
  }
  // Everything stops (a new visit, the page's Play ending).
  clear() {
    this.waiting.length = 0;
    this.sounding = null;
  }
}

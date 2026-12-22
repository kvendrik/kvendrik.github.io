// One button and a way to look round. Mouse, touch, keys and gamepad all end up as: press, look, walk.
const HOLD = 130,
  SLOP = 9;
export class Input {
  constructor(el) {
    this.el = el;
    this.on = false;
    this.press = false;
    this.hit = false;
    this.lx = this.ly = 0;
    this.keys = new Set();
    this.touch = false;
    this.sens = 1;
    this.pts = new Map();
    this.src = new Set();
    this.idle = 0;
    this.at = null; // where a mouse is that could not be locked, -1 to 1
    this.still = 0;
    this.away = false;
    this.refused = 0;
    this.lastKind = matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse';
    const down = (id, x, y) => {
      const p = { x, y, x0: x, y0: y, t: performance.now(), look: false, act: false };
      p.timer = setTimeout(() => {
        if (!p.look && this.pts.get(id) == p) {
          p.act = true;
          this.set(id, true);
        }
      }, HOLD);
      this.pts.set(id, p);
      if (this.pts.size > 1)
        for (const [k, q] of this.pts)
          if (k != id && q.look && !this.src.size) {
            clearTimeout(p.timer);
            p.act = true;
            this.set(id, true);
          }
    };
    const move = (id, x, y) => {
      const p = this.pts.get(id);
      if (!p) return;
      const dx = x - p.x,
        dy = y - p.y;
      p.x = x;
      p.y = y;
      if (!p.look && !p.act && Math.hypot(x - p.x0, y - p.y0) > SLOP) {
        p.look = true;
        clearTimeout(p.timer);
      }
      if (p.look || p.act) this.turn(-dx * 1.7, -dy * 1.7, p.act ? 0.55 : 1);
    };
    const up = (id) => {
      const p = this.pts.get(id);
      if (!p) return;
      clearTimeout(p.timer);
      this.pts.delete(id);
      if (p.act) this.set(id, false);
      else if (!p.look) {
        this.set(id, true);
        setTimeout(() => this.set(id, false), 110);
      }
    };
    const live = () => this.on;
    el.addEventListener('pointerdown', (e) => {
      if (!live()) return;
      this.lastKind = e.pointerType == 'touch' ? 'touch' : 'mouse';
      if (!this.locked) el.setPointerCapture?.(e.pointerId);
      if (e.pointerType == 'mouse') {
        if (e.button == 0) this.set('mouse', true);
        if (!this.locked) this.lock(); // refused before, right after Escape for one
        return;
      }
      down(e.pointerId, e.clientX, e.clientY);
    });
    el.addEventListener('pointermove', (e) => {
      if (!live()) return;
      if (e.pointerType == 'mouse') {
        if (!this.away && Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400)
          this.turn(-e.movementX, -e.movementY);
        this.away = false;
        this.still = 0;
        this.at = this.locked
          ? null
          : [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1];
        return;
      }
      move(e.pointerId, e.clientX, e.clientY);
    });
    el.addEventListener('pointerleave', () => {
      this.away = true;
      this.at = null;
    });
    for (const n of ['pointerup', 'pointercancel'])
      el.addEventListener(n, (e) => {
        this.set('mouse', false);
        up(e.pointerId);
      });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener(
      'touchstart',
      (e) => {
        if (live()) e.preventDefault();
      },
      { passive: false },
    );
    addEventListener('keydown', (e) => {
      if (!live() || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.code;
      if (/^(Arrow|Space)/.test(k)) e.preventDefault();
      if (e.repeat) return;
      this.lastKind = 'keys';
      this.keys.add(k);
      if (k == 'Space' || k == 'Enter' || k == 'KeyE') this.set('key', true);
    });
    addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code == 'Space' || e.code == 'Enter' || e.code == 'KeyE') this.set('key', false);
    });
    addEventListener('blur', () => this.clear());
    document.addEventListener('pointerlockerror', () => this.refused++);
  }
  set(id, b) {
    if (b && this.on) {
      if (!this.src.size) this.hit = true;
      this.src.add(id);
      this.idle = 0;
    } else this.src.delete(id);
    this.press = this.src.size > 0;
  }
  clear() {
    this.src.clear();
    this.keys.clear();
    for (const p of this.pts.values()) clearTimeout(p.timer);
    this.pts.clear();
    this.press = this.hit = false;
    this.lx = this.ly = 0;
    this.at = null;
  }
  turn(x, y, k = 1) {
    this.lx += x * 0.0019 * this.sens * k;
    this.ly += y * 0.0019 * this.sens * k;
    if (Math.abs(x) + Math.abs(y) > 0.5) this.idle = 0;
  }
  lock() {
    if (this.lastKind == 'touch' || this.refused > 3 || !this.el.requestPointerLock) return;
    try {
      const p = this.el.requestPointerLock({ unadjustedMovement: false });
      p?.catch?.(() => {});
    } catch {}
  }
  get locked() {
    return document.pointerLockElement == this.el;
  }
  // once per frame: gamepad and keys; returns look and walk
  poll(dt) {
    this.idle += dt;
    const K = this.keys,
      d = (a, b) => (K.has(a) ? 1 : 0) - (K.has(b) ? 1 : 0);
    let yaw = this.lx + d('ArrowLeft', 'ArrowRight') * dt * 1.25,
      pitch = this.ly + d('ArrowUp', 'ArrowDown') * dt * 0.9,
      f = d('KeyW', 'KeyS'),
      s = d('KeyD', 'KeyA');
    this.lx = this.ly = 0;
    this.still += dt;
    if (this.at && this.still < 3) {
      // at the edge of the window the mouse cannot go on, so the view does
      const edge = (v) => Math.sign(v) * Math.max(0, (Math.abs(v) - 0.84) / 0.16) ** 1.5;
      yaw -= edge(this.at[0]) * dt * 1.5;
      pitch -= edge(this.at[1]) * dt * 0.8;
    }
    const g = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
    if (g && this.on) {
      const z = (v) => (Math.abs(v || 0) < 0.16 ? 0 : v - Math.sign(v) * 0.16),
        b = g.buttons[0]?.pressed || g.buttons[7]?.pressed || g.buttons[5]?.pressed;
      yaw -= z(g.axes[2]) * dt * 2.3;
      pitch -= z(g.axes[3]) * dt * 1.6;
      f -= z(g.axes[1]);
      s += z(g.axes[0]);
      if (b != !!this.pad) {
        this.pad = b;
        this.set('pad', b);
        this.lastKind = 'pad';
      }
      if (Math.abs(z(g.axes[2])) + Math.abs(z(g.axes[3])) > 0) this.idle = 0;
    }
    if (yaw || pitch || f || s) this.idle = 0;
    const hit = this.hit;
    this.hit = false;
    return this.on
      ? {
          yaw,
          pitch,
          f: Math.max(-1, Math.min(1, f)),
          s: Math.max(-1, Math.min(1, s)),
          press: this.press,
          hit,
        }
      : { yaw: 0, pitch: 0, f: 0, s: 0, press: false, hit: false };
  }
}

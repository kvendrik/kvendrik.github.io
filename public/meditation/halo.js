// Each point stays attached to the same part of a slowly folding circular
// ribbon. Its projected edges catch the light as the surface turns.
export function createHalo(canvas) {
  const ctx = canvas.getContext('2d', {alpha:false});
  if (!ctx) return { strike() {} };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = 2 * Math.PI, sin = Math.sin, cos = Math.cos;
  const N = 1440, segments = N + 1;
  let seed = 72419;
  const rand = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296;
  const normal = () => (rand()+rand()+rand()+rand()+rand()+rand()-3) * Math.SQRT2;
  const field = () => new Float32Array(segments);
  const mid = field(), sweep = field(), bend = field(), twist = field(), side = field();
  const batches = [];
  function scatter(count, size, light, spread, kind, phase) {
    const points = new Float32Array(count * 7);
    for (let j = 0; j < points.length; j += 7) {
      const t = rand() * tau, u = phase == null ? rand()*tau : phase + normal()*.073, v = rand() * 2 - 1;
      points[j] = t * N / tau;
      points[j+1] = cos(t);
      points[j+2] = sin(t);
      points[j+3] = kind === 0 ? cos(u) : v;
      points[j+4] = kind === 0 ? sin(u) : v*v - .5;
      points[j+5] = kind === 0 ? sin(2*u) : sin(v*4);
      points[j+6] = normal() * spread;
    }
    batches.push({ points, size, light, kind });
  }
  scatter(8500, .74, .22, .024, 1);
  scatter(10200, .82, .39, .0052, 0);
  scatter(4200, 1, .57, .0017, 0);
  scatter(3900, .92, .48, .0025, 1);
  scatter(1200, 1.28, .63, .013, 1);
  scatter(1100, 1.05, .34, .047, 0);
  scatter(3300, .8, .42, .00085, 0, .75);
  scatter(4000, .82, .44, .0011, 0, 3.64);
  scatter(2400, .7, .33, .00063, 0, 4.9);

  // Accumulate subpixel highlights in one monochrome buffer. This replaces
  // tens of thousands of individual Canvas draw calls with a single transfer.
  let image, pixels, intensity;
  const colors = new Uint32Array(256);
  for (let i=0; i<256; i++) colors[i] = (255<<24) | (i*65793);

  let sidePx, density, previous = 0, time = 0, hitAt = -5000;
  let frameId;
  function paint(now) {
    const age = Math.max(0, now - hitAt) / 1000;
    const bell = still.matches ? 0 : Math.exp(-age*1.35) * sin(age*3.1);
    const t = time * .24;
    const radius = .363 + .006*sin(time*.89) + bell*.042;
    const s = sidePx, center = s/2;
    intensity.fill(0);
    for (let i=0; i <= N; i++) {
      const a = i*tau/N;
      const p = 2*a + .9*t - .8;
      mid[i] = radius + .005*sin(3*a-.64*t+.2) + .004*sin(2*a+.76*t+1.6) + .003*cos(5*a+.5*t);
      const envelope = 1 + .26*sin(p) + .18*cos(3*a-1.6*t+.5) + bell*.4;
      sweep[i] = (.021*cos(2*a+t+1.1) + .009*sin(3*a-1.7*t))*envelope;
      bend[i] = .014*sin(3*a-.85*t-.25) + .011*cos(2*a+1.55*t-.2);
      twist[i] = .006*cos(4*a+1.15*t) + .003*sin(5*a-1.2*t);
      side[i] = .017*sin(3*a+1.4*t-.6) - .011*sin(2*a-1.3*t-.5);
    }
    const rot = .25 + .115*sin(t*.72);
    const c = cos(rot), sn = sin(rot);
    for (const {points, size, light, kind} of batches) {
      const energy = size*size*density*density * light * 238;
      for (let j=0; j<points.length; j+=7) {
        const i = points[j] | 0;
        const x = points[j+3], y = points[j+4], z = points[j+5];
        const radius = kind === 0
          ? mid[i] + x*sweep[i] + y*bend[i] + z*twist[i]
          : mid[i] + side[i] + x*bend[i]*.66 + y*sweep[i]*.68 + z*twist[i];
        const r = (radius + points[j+6])*s;
        const px = center + r*(points[j+1]*c - points[j+2]*sn);
        const py = center + r*(points[j+2]*c + points[j+1]*sn);
        if (px<0 || px>=s-1 || py<0 || py>=s-1) continue;
        const ix = px|0, iy = py|0, a = px-ix, b = py-iy;
        const k = ix + iy*s;
        intensity[k] += energy*(1-a)*(1-b);
        intensity[k+1] += energy*a*(1-b);
        intensity[k+s] += energy*(1-a)*b;
        intensity[k+s+1] += energy*a*b;
      }
    }
    for (let i=0; i<pixels.length; i++) pixels[i] = colors[intensity[i]];
    ctx.putImageData(image,0,0);
  }
  function resize() {
    const w = canvas.clientWidth;
    const px = Math.min(1016, Math.round(w * Math.max(1.35, window.devicePixelRatio || 1)));
    if (!px || px === sidePx) return;
    canvas.width = canvas.height = sidePx = px;
    density = px / 572;
    image = ctx.createImageData(px,px);
    pixels = new Uint32Array(image.data.buffer);
    intensity = new Uint8ClampedArray(px*px);
    paint(performance.now());
  }
  function animate(now) {
    if (now - previous >= 1000/30-1.2) {
      time += previous ? Math.min((now-previous)/1000, .05) : 0;
      previous = now;
      paint(now);
    }
    frameId = requestAnimationFrame(animate);
  }
  function play() {
    cancelAnimationFrame(frameId);
    previous = 0;
    if (!document.hidden && !still.matches) frameId = requestAnimationFrame(animate);
  }
  new ResizeObserver(resize).observe(canvas);
  document.addEventListener('visibilitychange',play);
  still.addEventListener('change',play);
  resize();
  play();
  return {
    strike() { hitAt = performance.now() }
  };
}

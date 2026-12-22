// Does the picture find the right size by itself? Plays five minutes on pretend machines, without drawing.
// node test/pace.mjs      exits 1 if anything is wrong
import { launch, serve } from './browser.mjs';

const srv = serve(),
  b = await launch(),
  pg = await b.newPage({ viewport: { width: 320, height: 180 } });
await pg.goto(`${srv.url}?silent&q=low`);
await pg.waitForFunction('window.U&&U.ready', null, { timeout: 90000 });
const results = await pg.evaluate(() => {
  // name, milliseconds a frame takes at size s, milliseconds between two pictures on the screen, least fps, least size, most changes
  const machines = [
      ['fast card', (s) => 6 * s * s, 16.67, 59, 1, 0],
      ['fast card, 144 Hz', (s) => 5 * s * s, 6.94, 135, 1, 0],
      ['20 ms at full size', (s) => 20 * s * s, 16.67, 55, 0.8, 12],
      ['24 ms at full size', (s) => 24 * s * s, 16.67, 55, 0.7, 14],
      ['30 ms at full size', (s) => 30 * s * s, 16.67, 55, 0.6, 26],
      ['45 ms at full size', (s) => 45 * s * s, 16.67, 55, 0.5, 26],
      ['80 ms at full size', (s) => 80 * s * s, 16.67, 50, 0.45, 14],
      ['slow processor, 30 ms', (s) => 30 + 3 * s * s, 16.67, 28, 0.6, 18],
      ['50 Hz screen', (s) => 8 * s * s, 20, 49, 1, 3],
      ['battery saver, 30 fps', (s) => 8 * s * s, 33.33, 29, 1, 3],
      ['battery saver, off after a minute', (s) => 8 * s * s, 0, 59, 1, 3],
    ],
    start = JSON.stringify({ ...U.pace, t: [] }),
    out = [];
  for (const queue of [0, 1])
    // may the card begin a frame while the last one waits for the screen?
    for (const [name, cost, beat, fps, size, changes] of machines) {
      Object.assign(U.pace, JSON.parse(start));
      U.R.scale = 1;
      let now = 0,
        done = 0,
        seed = 7,
        last = 1,
        n = 0,
        late = 0;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      while (now < 3e5) {
        const h = beat || (now < 6e4 ? 33.33 : 16.67),
          hitch = random() < 0.004 ? 40 : 0;
        done = Math.max(done, now - queue * h) + cost(U.R.scale) * (0.97 + 0.06 * random()) + hitch;
        const next = Math.max(now + h, Math.ceil(done / h - 1e-6) * h);
        U.pace.add(next - now + (random() - 0.5) * 0.6);
        now = next;
        if (now > 2.4e5) late++;
        if (U.R.scale != last) n++;
        last = U.R.scale;
      }
      const got = late / 60;
      out.push([
        got >= fps && last >= size && n <= changes,
        `${name}${queue ? ', queued' : ''}: ${got.toFixed(0)} fps at size ${last.toFixed(2)}, ${n} changes`,
      ]);
    }
  return out;
});
for (const [fine, line] of results) console.log((fine ? '  ok   ' : '  FAIL ') + line);
await b.close();
srv.close();
process.exit(results.every((r) => r[0]) ? 0 : 1);

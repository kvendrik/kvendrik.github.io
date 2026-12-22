/* Collage layout engine. Pure functions, no DOM.

   A layout is a tree of splits. A leaf is one photo, by its index in the photo order. A split puts its
   children side by side ("x") or stacks them ("y"). Each child's share of the split comes from its
   natural aspect ratio, so photos keep as much of their frame as they can; a split can also pin some
   children to a fixed share (the big top row of the Strips and Mosaic templates).

   buildLayout(aspects, opts) returns the tree and one rect per photo, in canvas units. */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const leaf = (i) => ({ leaf: i });
export const split = (dir, kids, fixed) => (kids.length === 1 ? kids[0] : { dir, kids, fixed });

/* Natural aspect (width / height) of a subtree: side by side the widths add up at a shared height,
   stacked the heights add up at a shared width. */
export function aspectOf(node, A) {
  if ("leaf" in node) return A[node.leaf];
  const as = node.kids.map((k) => aspectOf(k, A));
  return node.dir === "x" ? as.reduce((s, a) => s + a, 0) : 1 / as.reduce((s, a) => s + 1 / a, 0);
}

/* Place a tree in a rect. g is the gutter. Pushes {i, x, y, w, h} into out. */
export function place(node, r, g, A, out = []) {
  if ("leaf" in node) { out.push({ i: node.leaf, x: r.x, y: r.y, w: r.w, h: r.h }); return out; }
  const n = node.kids.length, horiz = node.dir === "x";
  const along = horiz ? r.w : r.h, avail = Math.max(0, along - g * (n - 1));
  const fixed = node.fixed || [];
  let fixedSum = 0, autoSum = 0;
  const auto = node.kids.map((k, j) => {
    if (fixed[j] != null) { fixedSum += fixed[j]; return 0; }
    const a = aspectOf(k, A), w = horiz ? a : 1 / a;
    autoSum += w;
    return w;
  });
  const rest = Math.max(0, 1 - fixedSum);
  let pos = horiz ? r.x : r.y;
  node.kids.forEach((k, j) => {
    const share = fixed[j] != null ? (autoSum > 0 ? fixed[j] : fixed[j] / fixedSum) : (rest * auto[j]) / autoSum;
    const len = avail * share;
    const kr = horiz ? { x: pos, y: r.y, w: len, h: r.h } : { x: r.x, y: pos, w: r.w, h: len };
    place(k, kr, g, A, out);
    pos += len + g;
  });
  return out;
}

/* ---------- templates ---------- */

/* Split n into r groups as evenly as possible, smaller groups first: 5 in 2 -> [2, 3]. */
export function even(n, r) {
  r = clamp(r, 1, n);
  const base = Math.floor(n / r), extra = n % r;
  return Array.from({ length: r }, (_, j) => base + (j >= r - extra ? 1 : 0));
}

/* Rows of photos, filled in order. counts [2, 3, 3] = a row of 2, then two rows of 3. */
export function rowsTree(counts, hero = false) {
  let i = 0;
  const rows = counts.map((c) => split("x", Array.from({ length: c }, () => leaf(i++))));
  const fixed = hero && counts.length > 1 ? [heroShare(counts.length)] : undefined;
  return split("y", rows, fixed);
}
// the top row's share of the height; with many rows below it gives way, so they don't become slivers
export const heroShare = (rows) => (rows === 2 ? 0.6 : rows === 3 ? 0.55 : Math.max(0.3, 0.5 - 0.05 * (rows - 4)));

/* Strips: a big top row of two, then strips of three. With 8 photos: 2 / 3 / 3. */
export function stripCounts(n) {
  if (n <= 2) return [n];
  if (n === 3) return [1, 2];
  const top = 2, k = n - top;
  return [top, ...even(k, Math.max(1, Math.round(k / 3)))];
}

/* Mosaic: a top row of two, then one big photo beside a block of small ones in rows.
   With 8 photos: 2 on top, then 1 beside rows of 2 and 3. variant: 0-3 mirror the bottom row and
   switch between a top row of two and a single full-width hero. */
export function mosaicTree(n, variant = 0) {
  if (n === 1) return leaf(0);
  if (n === 2) return split("x", [leaf(0), leaf(1)]);
  if (n === 3) return split("x", [leaf(0), split("y", [leaf(1), leaf(2)])]);
  const single = variant % 4 >= 2, mirror = variant % 2 === 1;
  const topN = single ? 1 : 2;
  let i = 0;
  const top = split("x", Array.from({ length: topN }, () => leaf(i++)));
  const big = leaf(i++);
  const k = n - i;
  let block;
  if (k === 1) block = leaf(i++);
  else {
    const counts = even(k, Math.max(2, Math.ceil(k / 3)));
    block = split("y", counts.map((c) => split("x", Array.from({ length: c }, () => leaf(i++)))));
  }
  const bottom = split("x", mirror ? [block, big] : [big, block]);
  return split("y", [top, bottom], [single ? 0.5 : 0.56]);
}

/* ---------- scoring ---------- */

/* Lower is better. Weighs how much of each photo gets cropped, cells too thin to read, and whether the
   layout has a clear hierarchy instead of a flat grid. */
export function score(cells, A, W, H) {
  const n = cells.length;
  let area = 0, lost = 0, thin = 0;
  const minSide = Math.min(W, H);
  for (const c of cells) {
    const ar = c.w * c.h, a = A[c.i], ca = c.w / Math.max(c.h, 1e-6);
    area += ar;
    lost += ar * (1 - Math.min(a, ca) / Math.max(a, ca));
    const s = Math.min(c.w, c.h) / minSide;
    const lim = n <= 6 ? 0.2 : n <= 12 ? 0.14 : 0.1;
    if (s < lim) thin += (lim - s) / lim;
    const skew = Math.max(ca, 1 / ca);
    if (skew > 2.6) thin += (skew - 2.6) * 0.35;
  }
  const crop = lost / area;
  let hier = 0;
  if (n >= 4) {
    const areas = cells.map((c) => c.w * c.h).sort((p, q) => q - p);
    const ratio = areas[0] / areas[Math.floor(n / 2)];
    if (ratio < 1.6) hier += (1.6 - ratio) * 0.12;
    if (ratio > 6) hier += (ratio - 6) * 0.04;
    const first = cells.find((c) => c.i === 0);
    if (first && first.w * first.h < areas[Math.min(1, n - 1)] - 1e-6) hier += 0.05; // the first photo leads
  }
  return crop + thin * 0.5 + hier;
}

/* ---------- candidates for Auto ---------- */

function* compositions(n, maxPart, maxParts, prefix = []) {
  if (n === 0) { yield prefix; return; }
  if (prefix.length >= maxParts) return;
  for (let p = 1; p <= Math.min(maxPart, n); p++) yield* compositions(n - p, maxPart, maxParts, [...prefix, p]);
}

function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* A random guillotine tree over photos lo..hi-1, keeping their order. */
function randomTree(lo, hi, rng) {
  if (hi - lo === 1) return leaf(lo);
  const n = hi - lo, mid = lo + clamp(Math.round(n / 2 + (rng() - 0.5) * n * 0.8), 1, n - 1);
  const dir = rng() < 0.5 ? "x" : "y";
  return flatten(split(dir, [randomTree(lo, mid, rng), randomTree(mid, hi, rng)]));
}
function flatten(node) {
  if ("leaf" in node) return node;
  const kids = [];
  for (const k of node.kids.map(flatten)) {
    if (!("leaf" in k) && k.dir === node.dir && !k.fixed && !node.fixed) kids.push(...k.kids);
    else kids.push(k);
  }
  return { dir: node.dir, kids, fixed: node.fixed };
}

const transpose = (node) => ("leaf" in node ? node : { dir: node.dir === "x" ? "y" : "x", kids: node.kids.map(transpose), fixed: node.fixed });

function candidates(n, A) {
  const out = [];
  const maxPart = n <= 4 ? n : 4, maxRows = Math.min(6, n);
  if (n <= 14) {
    for (const c of compositions(n, maxPart, maxRows)) {
      if (c.length < Math.ceil(n / 4)) continue;
      out.push(rowsTree(c));
      out.push(transpose(rowsTree(c)));
    }
  } else {
    for (let r = Math.ceil(n / 4); r <= Math.min(maxRows + 2, n); r++) {
      out.push(rowsTree(even(n, r)));
      out.push(rowsTree(even(n, r).reverse()));
    }
  }
  out.push(rowsTree(stripCounts(n), true));
  for (let v = 0; v < 4; v++) out.push(mosaicTree(n, v));
  let seed = n * 7919;
  for (const a of A) seed = (seed * 31 + Math.round(a * 1000)) | 0;
  const rng = mulberry32(seed);
  for (let t = 0; t < 80; t++) out.push(randomTree(0, n, rng));
  return out;
}

/* Strip options for Shuffle: a top row of one or two, then strips of two to four. */
function stripOptions(n) {
  const out = [];
  for (const c of compositions(n, Math.min(4, n), Math.min(5, n))) {
    if (c.length < 2 && n > 2) continue;
    if (c[0] > 2) continue;
    out.push(c);
  }
  return out.length ? out : [[n]];
}

const signature = (cells) => cells.map((c) => `${c.i}:${Math.round(c.x)},${Math.round(c.y)},${Math.round(c.w)}`).join("|");

/* ---------- entry point ---------- */

/* aspects: width/height per photo, in order.
   opts: { W, H, frame, gutter (fractions of W), mode: "auto" | "strips" | "mosaic", counts, variant }
   Returns { tree, cells, counts?, options } — options is how many distinct layouts Shuffle cycles. */
export function buildLayout(aspects, opts) {
  const A = aspects.map((a) => clamp(a || 1, 0.2, 5));
  const n = A.length, { W, H } = opts;
  const f = (opts.frame ?? 0.01) * W, g = (opts.gutter ?? 0.0065) * W;
  const root = { x: f, y: f, w: W - 2 * f, h: H - 2 * f };
  if (n === 0) return { tree: null, cells: [], options: 0 };
  const v = Math.max(0, opts.variant | 0);
  const run = (tree) => place(tree, root, g, A);

  if (opts.mode === "strips") {
    // Shuffle walks the default first, then the best-scoring other strip counts.
    const base = stripCounts(n);
    const list = [base, ...stripOptions(n)
      .filter((c) => c.join() !== base.join())
      .map((c) => ({ c, s: score(run(rowsTree(c, true)), A, W, H) }))
      .sort((p, q) => p.s - q.s)
      .slice(0, 11)
      .map((o) => o.c)];
    const own = opts.counts && opts.counts.reduce((s, c) => s + c, 0) === n ? opts.counts : null;
    const counts = own || list[v % list.length];
    const tree = rowsTree(counts, true);
    return { tree, cells: run(tree), counts, options: list.length };
  }

  if (opts.mode === "mosaic") {
    const options = n >= 4 ? 4 : 1;
    const tree = mosaicTree(n, v % options);
    return { tree, cells: run(tree), options };
  }

  // Auto: rank every candidate and let Shuffle walk down the list.
  const seen = new Set(), ranked = [];
  for (const tree of candidates(n, A)) {
    const cells = run(tree), sig = signature(cells);
    if (seen.has(sig)) continue;
    seen.add(sig);
    ranked.push({ tree, cells, s: score(cells, A, W, H) });
  }
  ranked.sort((p, q) => p.s - q.s);
  const top = ranked.slice(0, Math.min(12, ranked.length));
  const pick = top[v % top.length];
  return { tree: pick.tree, cells: pick.cells, options: top.length };
}

/* Counts after a stepper change on row j: the row grows or shrinks by d and the photo moves to or from
   the next row (the previous one for the last row). Rows that reach zero disappear. */
export function stepCounts(counts, j, d) {
  const c = counts.slice();
  if (c.length === 1) return c;
  const k = j < c.length - 1 ? j + 1 : j - 1;
  if (d > 0 && c[k] <= 0) return c;
  if (d < 0 && c[j] <= 0) return c;
  c[j] += d; c[k] -= d;
  return c.filter((x) => x > 0);
}

/* Add or remove a row and spread the photos again: the top row keeps its size, the strips under it even out. */
export function addRow(counts) {
  const n = counts.reduce((s, c) => s + c, 0);
  if (counts.length >= n) return counts.slice();
  if (counts.length === 1) return even(n, 2);
  const [top, ...rest] = counts, k = n - top;
  // keep the top row as it is when the rows below can still have two each; a row of one in a strip is a sliver
  if (k >= 2 * (rest.length + 1)) return [top, ...even(k, rest.length + 1)];
  return even(n, counts.length + 1);
}
export function removeRow(counts) {
  if (counts.length < 2) return counts.slice();
  const n = counts.reduce((s, c) => s + c, 0);
  if (counts.length === 2) return [n];
  const [top, ...rest] = counts;
  return [top, ...even(n - top, rest.length - 1)];
}

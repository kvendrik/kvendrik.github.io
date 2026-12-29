import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';

const files = new Map();
function fingerprint(path) {
  if (!files.has(path)) {
    const bytes = readFileSync(path);
    files.set(path, { bytes: bytes.length, hash: hash(bytes) });
  }
  return files.get(path);
}
const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 12);
function published(url) {
  const path = 'public' + decodeURIComponent(new URL(url, 'https://kvendrik.com').pathname);
  return statSync(path).isDirectory() ? path + '/index.html' : path;
}

// Track inputs rather than the site's commit so unrelated deploys don't reopen reviews.
export function indexProject(project) {
  const assets = project.assets;
  const uses = new Map(assets.map((a) => [a.id, []]));
  for (const a of assets) {
    const paths = new Set([a.src, a.frame].filter(Boolean).map(published));
    if (project.id === 'portals' && a.frame) {
      const section = a.kind === 'clip' ? 'animations' : 'models';
      paths.add('public/portals/workshop/' + section + '/' + section + '.js');
    }
    if (project.id === 'piping-hot') {
      for (const file of a.kind === 'clip' ? ['game', 'draw', 'levels', 'sim', 'sound'] : ['sound'])
        paths.add('public/piping-hot/' + file + '.js');
    }
    const inputs = [...paths].map(fingerprint);
    a.bytes = inputs.reduce((n, file) => n + file.bytes, 0);
    a.revision = hash(JSON.stringify([a, inputs]));
    for (const target of new Set([
      ...(a.related ?? []),
      ...(a.actions ?? []).map((b) => b.sound).filter(Boolean),
    ])) {
      for (const b of assets) {
        if (b.id === target || b.set === target) uses.get(b.id).push(a.id);
      }
    }
  }
  for (const a of assets) a.usedBy = [...new Set(uses.get(a.id))];
}

export function levelUses(level, assets, lines) {
  const found = new Map();
  function add(id, description) {
    if (!found.has(id)) found.set(id, new Set());
    found.get(id).add(description);
  }
  function visit(o, context) {
    if (typeof o === 'string') {
      if (/^(sound|model|clip|voice):/.test(o)) add(o, context);
    } else if (Array.isArray(o)) {
      o.forEach((value) => visit(value, context));
    } else if (o && typeof o === 'object') {
      const name = o.label || o.id || context;
      if (typeof o.say === 'string' && lines[o.say]) add(lines[o.say].file, name);
      if (typeof o.file === 'string') {
        for (const a of assets) {
          if (a.kind === 'model' && a.src?.split('/').pop().split('.')[0] === o.file)
            add(a.id, name);
        }
      }
      for (const [k, v] of Object.entries(o))
        if (k !== 'note') visit(v, k === 'opening' ? 'Opening' : name);
    }
  }
  visit(level, level.label);
  for (const a of assets) {
    const places = found.get(a.set ?? a.id);
    if (places) (a.levels ??= []).push({ id: level.id, label: level.label, places: [...places] });
  }
}

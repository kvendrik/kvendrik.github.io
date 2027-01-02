// Adapt the game's registry without duplicating files, credits or dialogue.
import registry from '../portals/assets/registry.json';
import voice from '../portals/data/voice.json';

const lines = Object.values(voice.data.lines);
const root = '/portals/';
const url = (file) => root + (file.startsWith('assets/') ? file : 'assets/' + file);
const assets = [];
const clips = (prefix) =>
  registry.entries
    .filter((e) => e.id.startsWith('clip:' + prefix) && e.shipped !== false)
    .map((e) => e.id);

for (const entry of registry.entries) {
  if (entry.shipped === false) continue;
  const { id, kind, label, files, viewer, source } = entry;
  const name = id.split(':')[1];
  const base = { id, kind, label };
  if (kind === 'model') {
    const related = [];
    if (name === 'knife') related.push(...clips('knife'), 'sound:knife');
    if (name === 'hands') related.push(...clips('cast'), ...clips('close'), ...clips('knife'));
    const workshop = root + 'workshop/models/?model=' + name;
    assets.push({
      ...base,
      group: viewer?.group,
      related,
      workshop,
      // The ceremonial knife uses the game's procedural material. The raw glTF is unshaded.
      ...(files.length ? { src: url(files[0]) } : {}),
      ...(['knife', 'hands'].includes(viewer?.kind) && { frame: workshop }),
      thumb: entry.import?.thumb && url(entry.import.thumb),
      view: viewer?.view,
      rotation: entry.import?.rot,
      credit: [source.author, source.licence].filter(Boolean).join(' · '),
    });
  } else if (kind === 'clip') {
    const knife = name.startsWith('knife');
    const related = knife
      ? ['model:knife', 'sound:knife']
      : name === 'intro'
        ? ['voice:place', 'voice:that', 'sound:cistern-ambience']
        : ['model:hands', 'sound:portal-hum', 'sound:portal-whoosh'];
    assets.push({
      ...base,
      group: knife ? 'Knife' : name === 'intro' ? 'Cistern' : 'Portals',
      related,
      frame: root + 'workshop/animations/?clip=' + name + (name === 'intro' ? '&room=cistern' : ''),
    });
  } else if (kind === 'voice') {
    const line = lines.find((line) => line.file === id);
    assets.push({ ...base, src: url(files[0]), transcript: line?.transcript, group: 'Dialogue' });
  } else if (kind === 'sound') {
    // A set's permanent id opens its first take. Each take has its own link.
    for (const file of files) {
      const stem = file
        .split('/')
        .pop()
        .replace(/\.[^.]+$/, '');
      const title = stem.replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase());
      assets.push({
        ...base,
        src: url(file),
        group: files.length === 1 ? 'Environment' : label,
        ...(files.length > 1 && { id: id + '/' + stem, label: title, set: id }),
      });
    }
  }
}

export default {
  id: 'portals',
  label: 'Portals',
  game: root,
  info: {
    genre: 'First-person puzzle game',
    updated: '2026-12-14',
    description: 'You wake up in a buried cistern. Link two portals to find a way out.',
    cover: '/portals/assets/phone/cistern.jpg',
    devices: 'Computer with a keyboard and mouse',
    desktopOnly: true,
  },
  credits: root + 'credits/',
  initial: 'model:lion',
  assets,
  music: registry.entries
    .filter((e) => e.kind === 'music' && e.shipped !== false)
    .map((e) => e.label),
  mixer: root + 'workshop/',
};

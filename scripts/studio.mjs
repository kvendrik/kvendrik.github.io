import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { validateProjectInfo } from '../studio/project-info.js';
import { indexProject, levelUses } from '../studio/revisions.js';
import portals from '../studio/portals.js';
import pipingHot from '../studio/piping-hot.js';

const projects = [portals, pipingHot];
for (const file of readdirSync('studio/projects').sort()) {
  if (file.endsWith('.json'))
    projects.push(JSON.parse(readFileSync('studio/projects/' + file, 'utf8')));
}

const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
const refs = json('public/portals/workshop/models/refs.json');
for (const asset of portals.assets) {
  const links = refs[asset.set ?? asset.id]?.usedBy ?? [];
  asset.references = links.filter((id) => /^(code|data):/.test(id)).map((id) => id.split(':')[1]);
}
const lines = json('portals/data/voice.json').data.lines;
for (const level of json('portals/levels/index.json').levels) {
  levelUses(json('portals/levels/' + level.id + '.level.json'), portals.assets, lines);
}
const seen = new Set();
const local = (path) => typeof path === 'string' && /^\/[\w-]/.test(path) && !path.includes('\\');
for (const project of projects) {
  const { id, label, assets, initial } = project;
  if (!id || seen.has(id) || !label || !assets?.length) throw Error('Invalid Studio project ' + id);
  validateProjectInfo(project);
  seen.add(id);
  const byId = new Map(assets.map((a) => [a.id, a]));
  if (byId.size !== assets.length || (initial && !byId.has(initial)))
    throw Error('Check ids in ' + id);
  for (const a of assets) {
    const fail = (reason) => {
      throw Error('Studio ' + id + ' / ' + a.id + ' — ' + reason);
    };
    if (!a.id || !a.label || !['model', 'clip', 'sound', 'voice'].includes(a.kind))
      fail('invalid asset');
    if (a.kind === 'voice' && typeof a.transcript !== 'string') fail('missing transcript');
    if (a.kind === 'clip' && !a.frame) fail('missing clip frame');
    if (a.film && !a.frame) fail('a film needs the page it was recorded from');
    if (a.kind === 'voice' && !a.src) fail('missing voice recording');
    if (!a.src && !a.frame) fail('missing media');
    for (const path of [
      project.credits,
      project.mixer,
      a.src,
      a.thumb,
      a.frame,
      a.film,
      a.poster,
      a.workshop,
    ]) {
      if (path != null && !local(path)) fail('expected a site path for ' + path);
    }
    for (const link of a.related ?? []) {
      if (!byId.has(link) && !assets.some((b) => b.set === link)) fail('unknown reference ' + link);
    }
    for (const action of a.actions ?? []) {
      if (!action.label || !action.clip) fail('missing action label or animation name');
      if (action.sound) {
        const cue = byId.get(action.sound);
        if (!cue?.src || !['sound', 'voice'].includes(cue.kind)) fail('unknown cue ' + action.sound);
      }
    }
  }
  indexProject(project);
}

// Both load on demand. Each carries the licence of the library inside it.
for (const [name, library] of [['viewer', 'three'], ['dials', 'dialkit']]) {
  const result = await Bun.build({
    entrypoints: ['studio/' + name + '.js'],
    outdir: 'public/studio',
    target: 'browser',
    minify: true,
    banner: '/*!\n' + readFileSync('node_modules/' + library + '/LICENSE', 'utf8') + '\n*/',
  });
  if (!result.success) throw new AggregateError(result.logs, 'Studio ' + name + ' build failed');
}
writeFileSync('public/studio/dials.css', readFileSync('node_modules/dialkit/dist/styles.css'));
writeFileSync('public/studio/catalog.json', JSON.stringify(projects));
console.log('Studio built for', projects.map((p) => p.label).join(', '));

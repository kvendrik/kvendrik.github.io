import { statSync } from 'node:fs';
import { resolve, sep } from 'node:path';

// Both adapters and JSON manifests pass through here before we publish the catalog.
export function validateProjectInfo({ id, game, info }, root = 'public') {
  function fail(reason) {
    throw Error('Studio ' + id + ' — ' + reason + '. See public/studio/llms.txt');
  }
  function checkFile(url, field, page = false) {
    if (typeof url !== 'string' || !/^\/[\w-]/.test(url) || url.includes('\\'))
      fail('expected a same-site path for ' + field);
    const path = resolve(root, '.' + decodeURIComponent(new URL(url, 'https://kvendrik.com').pathname));
    if (!path.startsWith(resolve(root) + sep)) fail('invalid path for ' + field);
    const file = page && statSync(path, { throwIfNoEntry: false })?.isDirectory()
      ? resolve(path, 'index.html') : path;
    if (page && !/\.html?$/i.test(file)) fail('expected a live page for ' + field);
    if (!statSync(file, { throwIfNoEntry: false })?.isFile()) fail('missing ' + field + ' at ' + url);
  }
  checkFile(game, 'game', true);
  for (const key of ['genre', 'description', 'devices', 'cover']) {
    if (typeof info?.[key] !== 'string' || !info[key].trim()) fail('missing info.' + key);
  }
  const date = info.updated;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)
    fail('expected a real YYYY-MM-DD release date for info.updated');
  if (typeof info.desktopOnly !== 'boolean') fail('set info.desktopOnly to true or false');
  if (info.action !== undefined && (typeof info.action !== 'string' || !info.action.trim()))
    fail('expected a label for info.action');
  if (!/\.(avif|gif|jpe?g|png|svg|webp)$/i.test(info.cover.split(/[?#]/)[0]))
    fail('expected an image for info.cover');
  checkFile(info.cover, 'info.cover');
}

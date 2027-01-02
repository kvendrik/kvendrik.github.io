import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, posix } from 'node:path';

// Rewrite only the timer's local URLs, from leaves up to the entry page.
// A new scrub.js thus changes the URL of its importer, app.js, as well.
export function versionMeditation(root) {
  const versions = new Map();
  const active = new Set();
  const reference = /(["'])(https:\/\/kvendrik\.com\/meditation\/)?((?:\.\/)?[\w/-]+\.(?:js|css|webmanifest|woff2|png|svg|m4a|mp3))(?:\?v=[\w-]+)?\1/g;
  function version(file) {
    if (versions.has(file)) return versions.get(file);
    if (active.has(file)) throw new Error('Circular meditation asset reference in ' + file);
    active.add(file);
    const path = join(root, file);
    let bytes = readFileSync(path);
    if (/\.(html|webmanifest|css|js)$/.test(file)) {
      const source = bytes.toString().replace(/ data-meditation-build="[a-f0-9]+"/, '');
      const output = source.replace(reference, (_, quote, prefix, url) => {
        const child = posix.join(prefix ? '' : posix.dirname(file), url);
        return quote + (prefix || '') + url + '?v=' + version(child) + quote;
      });
      bytes = Buffer.from(output);
      if (output !== source) writeFileSync(path, bytes);
    }
    const tag = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
    active.delete(file);
    versions.set(file, tag);
    return tag;
  }
  const build = version('index.html');
  const index = join(root, 'index.html');
  const html = readFileSync(index, 'utf8').replace(/<html(?: data-meditation-build="[a-f0-9]+")? /, '<html data-meditation-build="' + build + '" ');
  writeFileSync(index, html);
  writeFileSync(join(root, 'version.json'), JSON.stringify({build}));
  return build;
}

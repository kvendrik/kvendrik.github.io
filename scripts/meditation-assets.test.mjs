import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { versionMeditation } from './meditation-assets.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'meditation-assets-'));
  t.after(() => rmSync(root, { recursive:true, force:true }));
  cpSync(new URL('../public/meditation/',import.meta.url), root, {recursive:true});
  const read = path => readFileSync(join(root,path),'utf8');
  function tag(file,asset) {
    const version = read(file).split(asset + '?v=')[1]?.slice(0,12);
    assert.match(version || '',/^[0-9a-f]{12}$/,asset + ' in ' + file);
    return version;
  }
  return {root,read,tag};
}

test('cache tags propagate from a nested module to its importer and the page', t => {
  const {root,read,tag} = fixture(t);
  const old = versionMeditation(root);
  const js = tag('index.html','app.js'), scrub = tag('app.js','scrub.js');
  const css = tag('index.html','style.css'), audio = tag('index.html','gong.m4a');
  assert.equal(versionMeditation(root),old);
  appendFileSync(join(root,'scrub.js'),'\n// updated gesture\n');
  const current = versionMeditation(root);
  assert.notEqual(current,old);
  assert.notEqual(tag('index.html','app.js'),js);
  assert.notEqual(tag('app.js','scrub.js'),scrub);
  assert.equal(tag('index.html','style.css'),css);
  assert.equal(tag('index.html','gong.m4a'),audio);
  assert.ok(read('index.html').includes('data-meditation-build="'+current+'"'));
  assert.equal(JSON.parse(read('version.json')).build,current);
});

test('preloads, icons and shared modules all resolve to identical versioned URLs', t => {
  const {root,read,tag} = fixture(t);
  versionMeditation(root);
  assert.equal(tag('index.html','gong.m4a'),tag('playback.js','gong.m4a'));
  assert.equal(tag('index.html','instrument-serif.woff2'),tag('style.css','instrument-serif.woff2'));
  assert.equal(tag('index.html','icon.png'),tag('app.webmanifest','icon.png'));
  assert.equal(tag('app.js','clock.js'),tag('scrub.js','clock.js'));
  assert.equal(tag('app.js','clock.js'),tag('digits.js','clock.js'));
  assert.equal(read('sound.js').split('gong.mp3?v='+tag('sound.js','gong.mp3')).length,3);
  assert.equal(JSON.parse(read('app.webmanifest')).start_url,'./');
  assert.ok(read('index.html').includes('href="shortcuts://"'));
});

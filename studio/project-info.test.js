import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateProjectInfo } from './project-info.js';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'studio-info-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'vault'));
  writeFileSync(join(root, 'vault/index.html'), '<title>Vault</title>');
  writeFileSync(join(root, 'vault/hall.svg'), '<svg/>');
  const info = {
    genre: 'Puzzle adventure',
    updated: '2026-12-14',
    description: 'Open a stone door by listening for the clicks.',
    cover: '/vault/hall.svg',
    devices: 'Phone or computer',
    desktopOnly: false,
  };
  return (fields = {}, game = '/vault/') =>
    validateProjectInfo({ id: 'vault', game, info: { ...info, ...fields } }, root);
}

test('live directories and HTML pages use their own artwork and action', (t) => {
  const validate = fixture(t);
  validate();
  validate({ action: 'Explore Vault', desktopOnly: true }, '/vault/index.html');
});

test('missing project details produce a useful message for agents', (t) => {
  const validate = fixture(t);
  for (const field of ['genre', 'description', 'devices', 'cover', 'desktopOnly', 'action']) {
    assert.throws(() => validate({ [field]: '  ' }), new RegExp('Studio vault .*info[.]' + field));
  }
  assert.throws(() => validate({ desktopOnly: 'false' }), /desktopOnly/);
});

test('the release date must be a real calendar day', (t) => {
  const validate = fixture(t);
  validate({ updated: '2024-02-29' });
  for (const updated of [undefined, '', '2026-02-29', '2027-13-01', '01/02/27', '2027-01-02T00:00Z']) {
    assert.throws(() => validate({ updated }), /info[.]updated/);
  }
});

test('an unpublished game or missing artwork fails the catalog build', (t) => {
  const validate = fixture(t);
  for (const path of ['', '/unknown/', '//example.com', 'https://example.com/', '/vault/hall.svg']) {
    assert.throws(() => validate({}, path), /game/);
  }
  for (const cover of ['/missing.webp', '/vault/index.html', '//example.com/cover.jpg']) {
    assert.throws(() => validate({ cover }), /info[.]cover/);
  }
});

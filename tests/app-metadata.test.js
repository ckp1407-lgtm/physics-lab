import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const html = read('index.html').toString('utf8');
const manifest = JSON.parse(read('manifest.webmanifest'));

function checkPng(path, size) {
  const bytes = read(path);
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16), size);
  assert.equal(bytes.readUInt32BE(20), size);
}
test('iOS and browser icons refer to valid square PNG files', () => {
  assert.match(html, /rel="apple-touch-icon" sizes="180x180" href="\.\/icons\/apple-touch-icon\.png\?v=0\.2\.1"/);
  assert.match(html, /rel="icon" type="image\/png" sizes="48x48" href="\.\/icons\/favicon\.png/);
  assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest/);
  assert.match(html, /name="apple-mobile-web-app-title" content="物理ラボ"/);
  assert.match(html, /<title>物理ラボ<\/title>/);
  checkPng('icons/apple-touch-icon.png', 180);
  checkPng('icons/favicon.png', 48);
});
test('manifest opens catalog within GitHub Pages path and specifies app icons', () => {
  assert.equal(manifest.name, '物理ラボ');
  assert.equal(manifest.short_name, '物理ラボ');
  assert.equal(manifest.display, 'standalone');
  const base = 'https://example.github.io/physics-lab/manifest.webmanifest';
  assert.equal(new URL(manifest.start_url, base).href, 'https://example.github.io/physics-lab/#home');
  assert.equal(new URL(manifest.scope, base).href, 'https://example.github.io/physics-lab/');
  assert.deepEqual(manifest.icons.map(i => i.sizes), ['192x192','512x512']);
  for (const icon of manifest.icons) checkPng(icon.src, Number(icon.sizes.split('x')[0]));
});

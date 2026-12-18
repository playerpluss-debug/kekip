const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('welcome UI uses SVG icons and explicit Google verification copy', () => {
  const html = read('public/welcome.html');
  const js = read('public/city-welcome.js');
  assert.ok(!html.includes('\u2726'));
  assert.equal((html.match(/<svg viewBox="0 0 16 16" aria-hidden="true"[^>]*fill="currentColor"/g) || []).length, 3);
  assert.match(js, /id="google"[^>]*><svg viewBox="0 0 48 48" aria-hidden="true" width="18" height="18"/);
  assert.ok(js.includes('Önce Google hesabını doğrula.'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const css=fs.readFileSync(new URL('../welcome.css', import.meta.url),'utf8');
test('primary buttons inside home reminders keep dark text on the lime background',()=>{
  // `.home-reminder .button` paints text lime; a primary (lime) button there must override it.
  assert.match(css,/\.home-reminder \.button\.primary\s*\{[^}]*color:\s*#151711/);
});

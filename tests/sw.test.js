import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('../app', import.meta.url));

test('ASSETS cobre todos os arquivos do app', () => {
  const source = readFileSync(join(app, 'sw.js'), 'utf8');
  const list = source.match(/const ASSETS = \[([\s\S]*?)\];/)[1];
  const assets = [...list.matchAll(/'([^']+)'/g)].map(m => m[1]);
  const files = readdirSync(app, { recursive: true })
    .filter(f => statSync(join(app, f)).isFile() && f !== 'sw.js')
    .map(f => `./${relative(app, join(app, f))}`);
  assert.deepEqual(assets.filter(a => a !== './').sort(), files.sort());
  assert.ok(assets.includes('./'));
  for (const a of assets) assert.ok(existsSync(join(app, a)), a);
});

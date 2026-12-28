import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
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

test('atualização é tudo ou nada: o fetch serve a cópia e não a altera', async () => {
  const handlers = {};
  let writes = 0;
  const cache = { match: async () => 'guardado', put: async () => { writes += 1; } };
  runInNewContext(readFileSync(join(app, 'sw.js'), 'utf8'), {
    self: { addEventListener: (type, fn) => { handlers[type] = fn; }, skipWaiting() {}, clients: { claim() {} } },
    caches: { open: async () => cache },
    location: { origin: 'http://x' }, URL, Request,
    fetch: async () => ({ ok: true, clone() { return this; } }),
  });
  let response;
  const pending = [];
  handlers.fetch({ request: { method: 'GET', url: 'http://x/js/app.js' }, respondWith: p => { response = p; }, waitUntil: p => pending.push(p) });
  assert.equal(await response, 'guardado');
  await Promise.all(pending);
  assert.equal(writes, 0);
});

test('versão do cache acompanha o conteúdo do app', () => {
  const hash = createHash('sha256');
  const files = readdirSync(app, { recursive: true })
    .filter(f => statSync(join(app, f)).isFile() && f !== 'sw.js').sort();
  for (const f of files) hash.update(f).update(readFileSync(join(app, f)));
  const expected = `pedido-sushi-${hash.digest('hex').slice(0, 8)}`;
  const actual = readFileSync(join(app, 'sw.js'), 'utf8').match(/const CACHE = '([^']+)'/)[1];
  assert.equal(actual, expected, `em app/sw.js, use const CACHE = '${expected}';`);
});

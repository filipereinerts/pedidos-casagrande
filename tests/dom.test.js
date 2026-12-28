import { test } from 'node:test';
import assert from 'node:assert/strict';
import { el } from '../app/js/dom.js';

test('filho ausente não vira texto na tela', () => {
  const appended = [];
  globalThis.document = { createElement: () => ({ append: (...c) => appended.push(...c) }) };
  el('div', {}, undefined, null, false, 'ok', 0);
  assert.deepEqual(appended, ['ok', 0]);
});

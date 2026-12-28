import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, ITEMS_BY_ID } from '../app/js/menu.js';

test('ordem, grupos e contagem por categoria', () => {
  const L = 'limited', U = 'unlimited';
  assert.deepEqual(CATEGORIES.map(c => [c.id, c.group, c.items.length]), [
    ['sashimi', L, 15], ['carpaccio', L, 3], ['jow', L, 20], ['nigiri', L, 9], ['temaki', L, 8],
    ['duplas', L, 3], ['ceviche', L, 2], ['entradas', L, 2], ['sobremesa', L, 9],
    ['sunomono', U, 2], ['quentes', U, 3], ['hotsushi', U, 3], ['hossomaki', U, 4],
    ['uramaki', U, 7], ['uramaki-especial', U, 25],
  ]);
});

test('ids únicos e todo item tem nome e descrição', () => {
  assert.equal(ITEMS_BY_ID.size, 115);
  for (const item of ITEMS_BY_ID.values()) {
    assert.ok(item.name.trim(), item.id);
    assert.ok(item.desc.trim(), item.id);
  }
});

test('exceções', () => {
  const polvo = ITEMS_BY_ID.get('sashimi-polvo');
  assert.deepEqual([polvo.quota, polvo.pieces, polvo.premiumOnly], ['polvo', 10, true]);
  assert.equal([...ITEMS_BY_ID.values()].filter(i => i.quota === 'gunkan').length, 4);
  assert.equal(ITEMS_BY_ID.get('entradas-shimeji-e-shitaki').freeInPremium, true);
  for (const i of CATEGORIES.find(c => c.id === 'carpaccio').items) {
    assert.deepEqual([i.quota, i.pieces], ['sashimi', 8]);
  }
});

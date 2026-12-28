import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newOrder, setPeople, setQty, limitFor, quotaStatus, visibleCategories, summary } from '../app/js/rules.js';
import { ITEMS_BY_ID } from '../app/js/menu.js';

const withItems = (items, people = 2, premium = false) => ({ people, premium, items });
const lines = order => summary(order).flatMap(c => c.lines);
const ids = order => visibleCategories('limited', order.premium).flatMap(c => c.items.map(i => i.id));

test('2 pessoas: 2 pedidos por categoria limitada', () => {
  for (const q of ['sashimi', 'jow', 'nigiri', 'temaki', 'duplas', 'ceviche', 'entrada', 'sobremesa']) {
    assert.equal(limitFor(q, 2, false), 2, q);
  }
});

test('sashimi e carpaccio dividem o limite', () => {
  let o = withItems({ 'sashimi-salmao': 1, 'carpaccio-carpaccio-salmao': 1 });
  assert.deepEqual(quotaStatus(o).sashimi, { used: 2, limit: 2, over: false });
  o = setQty(o, 'sashimi-salmao', 2);
  assert.equal(quotaStatus(o).sashimi.over, true);
});

test('fala do garçom', () => {
  const o = withItems({ 'sashimi-salmao-selado': 1, 'jow-salmao': 1, 'uramaki-filadelfia': 8 });
  assert.deepEqual(lines(o), [
    { text: '1 sashimi de salmão selado', detail: '5 sashimis' },
    { text: '1 jow de salmão', detail: '2 jows' },
    { text: 'uramaki filadélfia', detail: '8 peças' },
  ]);
  assert.deepEqual(summary(o).map(c => c.categoryName), ['Sashimi', 'Jow / Gunkan', 'Uramaki']);
});

test('premium desligado esconde e não conta', () => {
  const o = withItems({ 'sashimi-polvo': 1, 'jow-gunkan-brie': 2 }, 2, false);
  assert.ok(!ids(o).includes('sashimi-polvo') && !ids(o).includes('jow-gunkan-brie'));
  assert.equal(quotaStatus(o).polvo, undefined);
  assert.equal(quotaStatus(o).gunkan, undefined);
  assert.equal(quotaStatus(o).jow.used, 0);
  assert.deepEqual(summary(o), []);
  const on = { ...o, premium: true };
  assert.ok(ids(on).includes('sashimi-polvo'));
  assert.equal(lines(on).length, 2);
});

test('gunkan e polvo no premium', () => {
  const o = withItems({ 'jow-gunkan-brie': 2, 'sashimi-polvo': 1 }, 2, true);
  const s = quotaStatus(o);
  assert.deepEqual([s.gunkan.limit, s.polvo.limit, s.gunkan.used, s.jow.used, s.sashimi.used], [8, 1, 2, 0, 0]);
});

test('shimeji livre no premium', () => {
  const items = { 'entradas-shimeji-e-shitaki': 1 };
  assert.equal(quotaStatus(withItems(items)).entrada.used, 1);
  const premium = withItems(items, 2, true);
  assert.equal(quotaStatus(premium).entrada.used, 0);
  assert.deepEqual(lines(premium), [{ text: '1 shimeji e shitaki', detail: '1 porção' }]);
});

test('item desconhecido é ignorado', () => {
  const o = withItems({ 'nao-existe': 3 });
  assert.deepEqual(summary(o), []);
  assert.equal(quotaStatus(o).jow.used, 0);
});

test('pessoas e quantidades inválidas', () => {
  const o = newOrder();
  assert.deepEqual([0, -1, '', 2.7, 99].map(v => setPeople(o, v).people), [1, 1, 1, 2, 50]);
  const one = setQty(o, 'jow-salmao', 1);
  assert.deepEqual(setQty(one, 'jow-salmao', -1).items, {});
  assert.deepEqual(o.items, {});
});

test('mudar pessoas mantém itens', () => {
  const o = setPeople(withItems({ 'jow-salmao': 2 }), 4);
  assert.deepEqual(o.items, { 'jow-salmao': 2 });
  assert.equal(quotaStatus(o).jow.limit, 4);
});

test('nenhuma fala do garçom repete preposição', () => {
  const items = Object.fromEntries([...ITEMS_BY_ID.keys()].map(id => [id, 1]));
  const all = lines(withItems(items, 2, true)).map(l => l.text);
  assert.deepEqual(all.filter(t => /\bde d[oa]\b/.test(t)), []);
  assert.ok(all.includes('1 jow do chef'));
});

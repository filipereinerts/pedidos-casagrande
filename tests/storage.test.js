import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadState, persist, saveOrder, deleteOrder } from '../app/js/storage.js';

const fake = (initial = null) => {
  let value = initial;
  return { getItem: () => value, setItem: (_, v) => { value = v; } };
};
const empty = { saved: [], draft: null };
const order = { people: 2, premium: false, items: { 'jow-salmao': 1 } };

test('salva e recarrega "Filipe + Gabi" igual', () => {
  const storage = fake();
  const { state, id } = saveOrder(loadState(storage), 'Filipe + Gabi', order);
  assert.equal(persist(storage, state), true);
  assert.deepEqual(loadState(storage).saved, [{ id, name: 'Filipe + Gabi', ...order }]);
});

test('nome vazio é recusado', () => {
  assert.equal(saveOrder(empty, '   ', order), null);
});

test('nome repetido atualiza', () => {
  const first = saveOrder(empty, 'Filipe + Gabi', order);
  const second = saveOrder(first.state, ' filipe + gabi ', { ...order, people: 3 }, null, true);
  assert.equal(second.id, first.id);
  assert.equal(second.state.saved.length, 1);
  assert.equal(second.state.saved[0].people, 3);
});

test('atualizar este renomeia pelo id', () => {
  const first = saveOrder(empty, 'Casal', order);
  const { state } = saveOrder(first.state, 'Filipe + Gabi', order, first.id);
  assert.deepEqual(state.saved.map(s => s.name), ['Filipe + Gabi']);
});

test('salvar como novo não altera o original', () => {
  const first = saveOrder(empty, 'Casal', order);
  const { state } = saveOrder(first.state, 'Turma', { ...order, people: 8 });
  assert.deepEqual(state.saved.map(s => [s.name, s.people]), [['Casal', 2], ['Turma', 8]]);
});

test('salvo não muda junto com o pedido em edição', () => {
  const editing = { people: 2, premium: false, items: { 'jow-salmao': 1 } };
  const { state } = saveOrder(empty, 'Casal', editing);
  editing.items['jow-salmao'] = 9;
  assert.equal(state.saved[0].items['jow-salmao'], 1);
});

test('excluir', () => {
  const { state, id } = saveOrder(empty, 'Casal', order);
  assert.deepEqual(deleteOrder(state, id).saved, []);
});

test('JSON corrompido ou formato errado', () => {
  for (const raw of ['{', 'null', '{"saved":5}', '{"saved":[null,{"id":1}],"draft":{}}']) {
    assert.deepEqual(loadState(fake(raw)), empty, raw);
  }
});

test('armazenamento que lança', () => {
  const blocked = { getItem() { throw new Error('bloqueado'); }, setItem() { throw new Error('bloqueado'); } };
  assert.deepEqual(loadState(blocked), empty);
  assert.equal(persist(blocked, empty), false);
  assert.deepEqual(loadState(null), empty);
});

test('nome de outro pedido não substitui sem confirmação', () => {
  const casal = saveOrder(empty, 'Casal', order);
  const turma = saveOrder(casal.state, 'Turma', { ...order, people: 8 });
  assert.deepEqual(saveOrder(turma.state, 'casal', { ...order, people: 8 }), { conflict: 'Casal' });
  const replaced = saveOrder(turma.state, 'casal', { ...order, people: 8 }, null, true);
  assert.equal(replaced.id, casal.id);
  assert.equal(replaced.state.saved.length, 2);
});

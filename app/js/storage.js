// Pedidos salvos e rascunho no armazenamento do navegador. Nunca lança erro.
const KEY = 'pedido-sushi:v1';

const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isOrder = o => isObject(o) && Number.isInteger(o.people) && isObject(o.items);
const isSaved = s => isOrder(s) && typeof s.id === 'string' && typeof s.name === 'string';

export function loadState(storage) {
  try {
    const data = JSON.parse(storage.getItem(KEY));
    return {
      saved: Array.isArray(data?.saved) ? data.saved.filter(isSaved) : [],
      draft: isOrder(data?.draft?.order) ? data.draft : null,
    };
  } catch {
    return { saved: [], draft: null };
  }
}

export function persist(storage, state) {
  try {
    storage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

const sameName = (a, b) => a.toLocaleLowerCase('pt-BR') === b.toLocaleLowerCase('pt-BR');

// Sem `replace`, um nome que já é de outro pedido volta como `{ conflict }`.
export function saveOrder(state, name, order, id = null, replace = false) {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const existing = state.saved.find(s => (id ? s.id === id : sameName(s.name, trimmed)));
  if (existing && !id && !replace) return { conflict: existing.name };
  const entry = {
    id: existing?.id ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name: trimmed,
    people: order.people,
    premium: order.premium,
    items: { ...order.items },
  };
  const saved = existing
    ? state.saved.map(s => (s === existing ? entry : s))
    : [...state.saved, entry];
  return { state: { ...state, saved }, id: entry.id };
}

export const deleteOrder = (state, id) => ({ ...state, saved: state.saved.filter(s => s.id !== id) });

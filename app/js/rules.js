// Regras do pedido: funções puras, sem tocar na tela.
import { CATEGORIES, ITEMS_BY_ID } from './menu.js';

const MAX_PEOPLE = 50;
// Quantos pedidos de cada limitado cabem por pessoa.
const PER_PERSON = {
  sashimi: 1, jow: 1, nigiri: 1, temaki: 1, duplas: 1, ceviche: 1, entrada: 1, sobremesa: 1, gunkan: 4,
};
const PREMIUM_QUOTAS = new Set(['gunkan', 'polvo']);

export const newOrder = (people = 2, premium = false) => ({ people, premium, items: {} });

export function setPeople(order, value) {
  const n = Math.floor(Number(value));
  return { ...order, people: n >= 1 ? Math.min(n, MAX_PEOPLE) : 1 };
}

export function setQty(order, itemId, qty) {
  const items = { ...order.items };
  if (qty > 0) items[itemId] = qty;
  else delete items[itemId];
  return { ...order, items };
}

export const effectiveQuota = (item, premium) =>
  (premium && item.freeInPremium ? null : item.quota);

// O polvo vale para a mesa toda; o resto, por pessoa.
export const limitFor = (quotaId, people, premium) =>
  (PREMIUM_QUOTAS.has(quotaId) && !premium ? 0
    : quotaId === 'polvo' ? 1 : PER_PERSON[quotaId] * people);

const visible = (item, premium) => premium || !item.premiumOnly;

export const visibleCategories = (group, premium) => CATEGORIES
  .filter(c => c.group === group)
  .map(c => ({ ...c, items: c.items.filter(i => visible(i, premium)) }));

const chosen = order => Object.entries(order.items)
  .map(([id, qty]) => [ITEMS_BY_ID.get(id), qty])
  .filter(([item]) => item && visible(item, order.premium));

export function quotaStatus(order) {
  const status = {};
  for (const quotaId of [...Object.keys(PER_PERSON), 'polvo']) {
    if (PREMIUM_QUOTAS.has(quotaId) && !order.premium) continue;
    status[quotaId] = { used: 0, limit: limitFor(quotaId, order.people, order.premium), over: false };
  }
  for (const [item, qty] of chosen(order)) {
    const s = status[effectiveQuota(item, order.premium)];
    if (!s) continue;
    s.used += qty;
    s.over = s.used > s.limit;
  }
  return status;
}

function line(category, item, qty) {
  const spoken = item.spoken ?? `${category.prefix} ${item.name.toLowerCase()}`.trim();
  const total = qty * item.pieces;
  return {
    text: item.quota ? `${qty} ${spoken}` : spoken,
    detail: `${total} ${item.unit[total === 1 ? 0 : 1]}`,
  };
}

export function summary(order) {
  return CATEGORIES.map(category => ({
    categoryName: category.name,
    lines: category.items
      .filter(item => order.items[item.id] > 0 && visible(item, order.premium))
      .map(item => line(category, item, order.items[item.id])),
  })).filter(c => c.lines.length);
}

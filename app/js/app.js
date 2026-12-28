// Telas do app. As regras ficam em rules.js e a gravação em storage.js.
import { newOrder, setPeople, setQty, effectiveQuota, quotaStatus, visibleCategories, summary } from './rules.js';
import { loadState, persist, saveOrder, deleteOrder } from './storage.js';

let storage = null;
try { storage = window.localStorage; } catch { /* armazenamento bloqueado: segue sem salvar */ }
let state = loadState(storage);

const $ = id => document.getElementById(id);

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter(c => c !== null && c !== false));
  return node;
}

let toastTimer;
function toast(message) {
  $('aviso').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('aviso').textContent = ''; }, 3000);
}

function commit(next) {
  state = next;
  const ok = persist(storage, state);
  if (!ok) toast('Não foi possível salvar neste aparelho.');
  return ok;
}

const order = () => state.draft.order;
const setOrder = next => commit({ ...state, draft: { ...state.draft, order: next } });
// `n` conta as telas empilhadas pelo app, para o voltar nunca sair dele.
const depth = () => history.state?.n ?? 0;
function show() {
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
function go(screen) {
  history.pushState({ n: depth() + 1 }, '', `#${screen}`);
  show();
}
function back() {
  if (depth() > 0) return history.back();
  history.replaceState(null, '', '#inicio');
  show();
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const people = n => plural(n, 'pessoa', 'pessoas');

const sortedItems = items => JSON.stringify(Object.entries(items).sort());
function hasUnsavedDraft() {
  const d = state.draft;
  if (!d || !Object.keys(d.order.items).length) return false;
  const s = state.saved.find(x => x.id === d.savedId);
  return !s || s.people !== d.order.people || s.premium !== d.order.premium
    || sortedItems(s.items) !== sortedItems(d.order.items);
}

function start(draft, screen) {
  if (hasUnsavedDraft() && !confirm('O pedido em andamento não foi salvo. Descartar?')) return;
  commit({ ...state, draft });
  go(screen);
}

function stepper(label, value, onChange, min = 0) {
  const output = el('output', {}, String(value));
  const minus = el('button', { type: 'button', 'aria-label': `Menos ${label}`, disabled: value <= min }, '−');
  const plus = el('button', { type: 'button', className: 'mais', 'aria-label': `Mais ${label}` }, '+');
  const change = delta => {
    value = onChange(value + delta);
    output.textContent = String(value);
    minus.disabled = value <= min;
  };
  minus.addEventListener('click', () => change(-1));
  plus.addEventListener('click', () => change(1));
  return el('div', { className: 'passo' }, minus, output, plus);
}

function topBar(title, canGoBack, extra = null) {
  $('topo').replaceChildren(
    el('div', { className: 'barra' },
      canGoBack && el('button', { type: 'button', className: 'voltar', 'aria-label': 'Voltar', onclick: back }, '‹'),
      el('h1', {}, title)),
    ...(extra ? [extra] : []));
}

const primary = (text, onclick) => el('button', { type: 'button', className: 'principal', onclick }, text);
const secondary = (text, onclick) => el('button', { type: 'button', className: 'secundario', onclick }, text);

function homeScreen() {
  topBar('Pedido Sushi', false);
  const list = el('ul', { className: 'salvos' }, ...state.saved.map(s => el('li', {},
    el('button', {
      type: 'button', className: 'abrir',
      onclick: () => start({ savedId: s.id, order: { people: s.people, premium: s.premium, items: { ...s.items } } }, 'resumo'),
    }, el('strong', {}, s.name), el('span', { className: 'suave' }, people(s.people) + (s.premium ? ', Premium' : ''))),
    el('button', {
      type: 'button', className: 'excluir', 'aria-label': `Excluir ${s.name}`,
      onclick: () => {
        if (!confirm(`Excluir o pedido “${s.name}”?`)) return;
        const draft = state.draft?.savedId === s.id ? { ...state.draft, savedId: null } : state.draft;
        commit({ ...deleteOrder(state, s.id), draft });
        render();
      },
    }, 'Excluir'))));
  $('tela').replaceChildren(
    state.saved.length ? list : el('p', { className: 'suave' }, 'Nenhum pedido salvo ainda. Monte um e salve com um nome para repetir depois.'),
    el('div', { className: 'pilha' },
      hasUnsavedDraft() && secondary('Continuar pedido em andamento', () => go('resumo'))));
  $('rodape').replaceChildren(primary('Novo pedido', () => start({ savedId: null, order: newOrder() }, 'mesa')));
}

function tableScreen() {
  topBar('A mesa', true);
  $('tela').replaceChildren(el('div', { className: 'mesa' },
    el('h2', {}, 'Quantas pessoas?'),
    stepper('pessoa', order().people, n => { setOrder(setPeople(order(), n)); return order().people; }, 1),
    el('label', { className: 'chave' },
      el('input', { type: 'checkbox', checked: order().premium, onchange: e => setOrder({ ...order(), premium: e.target.checked }) }),
      'Rodízio Premium')));
  $('rodape').replaceChildren(primary('Escolher limitados', () => go('limitados')));
}

const QUOTA_UNIT = { gunkan: ['Gunkan:', 'duplas'], polvo: ['Polvo:', 'pedido'] };
const QUOTA_NAME = {
  sashimi: 'Sashimi e carpaccio', jow: 'Jow', gunkan: 'Gunkan', polvo: 'Polvo', nigiri: 'Nigiri',
  temaki: 'Temaki', duplas: 'Duplas', ceviche: 'Ceviche', entrada: 'Entradas quentes', sobremesa: 'Sobremesa',
};

function menuScreen(group) {
  const limited = group === 'limited';
  const categories = visibleCategories(group, order().premium);
  const counters = [];
  const refresh = () => {
    const status = quotaStatus(order());
    for (const { node, quotas } of counters) {
      node.replaceChildren(...quotas.map(q => {
        const { used, limit, over } = status[q];
        const [prefix, unit] = QUOTA_UNIT[q] ?? ['', limit === 1 ? 'pedido' : 'pedidos'];
        return el('span', { className: over ? 'estourou' : '' },
          `${prefix} ${used} de ${limit} ${unit}${over ? ', passou do limite' : ''}`.trim());
      }));
    }
  };

  const sections = categories.map(c => {
    const counter = el('div', { className: 'contadores', 'aria-live': 'polite' });
    const quotas = [...new Set(c.items.map(i => effectiveQuota(i, order().premium)).filter(Boolean))];
    counters.push({ node: counter, quotas });
    const rows = c.items.map(item => {
      const qty = order().items[item.id] ?? 0;
      const row = el('div', { className: qty ? 'item marcado' : 'item' });
      row.append(
        el('div', {}, el('div', { className: 'nome' }, item.name), el('p', { className: 'desc' }, item.desc)),
        stepper(item.name, qty, n => {
          setOrder(setQty(order(), item.id, n));
          row.classList.toggle('marcado', n > 0);
          refresh();
          return Math.max(n, 0);
        }));
      return row;
    });
    return el('section', { id: `cat-${c.id}` },
      el('div', { className: 'cabeca' }, el('h2', {}, c.name), el('p', { className: 'nota' }, c.note), counter),
      ...rows);
  });

  topBar(limited ? 'Limitados' : 'Ilimitados', true, el('nav', { className: 'atalhos', 'aria-label': 'Categorias' },
    ...categories.map(c => el('button', { type: 'button', onclick: () => $(`cat-${c.id}`).scrollIntoView() }, c.name))));
  $('tela').replaceChildren(...sections);
  $('rodape').replaceChildren(limited
    ? primary('Escolher ilimitados', () => go('ilimitados'))
    : primary('Ver resumo', () => go('resumo')));
  refresh();
}

function summaryScreen() {
  topBar('Resumo', true);
  const groups = summary(order());
  const over = Object.entries(quotaStatus(order())).filter(([, s]) => s.over);
  const current = state.saved.find(s => s.id === state.draft.savedId);

  const save = (name, id) => {
    const result = saveOrder(state, name, order(), id);
    if (!result) return toast('Digite um nome para salvar.');
    const existed = state.saved.some(s => s.id === result.id);
    const ok = commit({ ...result.state, draft: { ...state.draft, savedId: result.id } });
    if (!ok) return;
    render();
    toast(`Pedido “${name.trim()}” ${existed ? 'atualizado' : 'salvo'}.`);
  };
  const nameInput = el('input', { type: 'text', maxLength: 40, placeholder: 'Ex.: Filipe + Gabi', autocomplete: 'off' });

  $('tela').replaceChildren(
    el('div', { className: 'comanda' },
      el('strong', {}, `${current ? `${current.name}: ` : ''}${people(order().people)}${order().premium ? ', Premium' : ''}`),
      ...(groups.length
        ? groups.flatMap(g => [el('h2', {}, g.categoryName),
          el('ul', {}, ...g.lines.map(l => el('li', {}, el('span', {}, l.text), el('small', {}, l.detail))))])
        : [el('p', {}, 'Nada escolhido ainda. Comece pelos limitados.')])),
    ...over.map(([q, s]) => el('p', { className: 'alerta' }, `${QUOTA_NAME[q]}: ${s.used} de ${s.limit}, passou do limite.`)),
    el('div', { className: 'pilha' },
      secondary('Ajustar limitados', () => go('limitados')),
      secondary('Ajustar ilimitados', () => go('ilimitados')),
      secondary('Mudar pessoas', () => go('mesa'))),
    el('form', { className: 'pilha', onsubmit: e => { e.preventDefault(); save(nameInput.value, null); } },
      current && el('button', { type: 'button', className: 'principal', onclick: () => save(current.name, current.id) }, `Atualizar “${current.name}”`),
      el('label', { className: 'campo' }, current ? 'Nome do novo pedido' : 'Salvar este pedido como', nameInput),
      el('button', { type: 'submit', className: current ? 'secundario' : 'principal' }, current ? 'Salvar como novo' : 'Salvar')));
  $('rodape').replaceChildren(secondary('Ir para o início', () => go('inicio')));
}

const SCREENS = {
  inicio: homeScreen,
  mesa: tableScreen,
  limitados: () => menuScreen('limited'),
  ilimitados: () => menuScreen('unlimited'),
  resumo: summaryScreen,
};

function render() {
  let name = location.hash.slice(1);
  if (!SCREENS[name] || (name !== 'inicio' && !state.draft)) name = 'inicio';
  document.body.dataset.page = name === 'ilimitados' ? 'paper' : 'menu';
  SCREENS[name]();
}

window.addEventListener('popstate', show);
render();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

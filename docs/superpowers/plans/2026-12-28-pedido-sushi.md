# Pedido Sushi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App web instalável que monta o pedido do rodízio, calcula os limites por pessoa e salva pedidos com nome.

**Architecture:** Site estático em `app/`. Cardápio como dados (`menu.js`), regras e persistência como funções puras testadas com `node:test`, e um `app.js` que só desenha telas. Service worker para uso sem internet.

**Tech Stack:** HTML, CSS, JavaScript (ES modules), `node --test` (Node 20), sem dependências e sem build.

**Spec:** `docs/2026-12-28-pedido-sushi-design.md`

Raiz do projeto: `/home/filipe/Projetos/pedido-sushi` (fotos do cardápio em `/home/filipe/Downloads/novo-app`). Todos os caminhos abaixo são relativos a ela.

## Global Constraints

- Textos da interface em português do Brasil; nome do app: "Pedido Sushi".
- Sem a marca do restaurante e sem as fotos do cardápio no app (nomes de pratos como "Hot Casagrande" ficam).
- Sem dependências, sem etapa de build. Só caminhos relativos (o GitHub Pages serve numa subpasta).
- Um celular só; funciona sem internet depois do primeiro acesso.
- Passar do limite avisa em vermelho, nunca bloqueia.
- Nomes e descrições aparecem sempre juntos; texto digitado pelo usuário entra na página só via `textContent`.
- Não publicar nada (GitHub ou outro) sem autorização.

## Review Focus

1. Premium desligado depois de escolher polvo ou gunkan: somem da tela, do contador e do resumo, e voltam ao religar.
2. Pedido salvo com item que não existe mais no cardápio: abre normalmente e ignora o item.
3. Armazenamento corrompido ou bloqueado: o app abre vazio e continua usável.
4. Salvar com nome vazio ou repetido: vazio é recusado; repetido atualiza o existente em vez de duplicar.
5. App atualizado depois de instalado: a versão nova chega na abertura seguinte com internet.

---

### Task 1: Projeto e cardápio

**Files:**
- Create: `package.json` (`{"type":"module","scripts":{"test":"node --test tests/"}}`), `.gitignore` (`*.heic`), `app/js/menu.js`, `tests/menu.test.js`

**Interfaces:**
- Produces:
  - `CATEGORIES: {id, name, group:'limited'|'unlimited', prefix:string, note:string, items: Item[]}[]`
  - `Item = {id, name, desc, quota:string|null, pieces:number, unit:[singular, plural], spoken?:string, premiumOnly?:true, freeInPremium?:true}`
  - `ITEMS_BY_ID: Map<string, Item>`; ids estáveis no formato `<categoria>-<slug-sem-acento>`

Ids de categoria, nesta ordem, e quantidade de itens (transcritos das fotos `*.heic`; para ler, converter para JPG fora do projeto):

| id | grupo | itens | prefix | quota | pieces | unit |
|---|---|---|---|---|---|---|
| sashimi | limited | 15 (inclui Polvo) | `sashimi de` | sashimi | 5 | sashimi/sashimis |
| carpaccio | limited | 3 | `` | sashimi | 8 | carpaccio/carpaccios |
| jow | limited | 20 (16 jow + 4 gunkan) | `jow de` | jow | 2 | jow/jows |
| nigiri | limited | 9 | `nigiri de` | nigiri | 2 | nigiri/nigiris |
| temaki | limited | 8 | `temaki de` | temaki | 1 | temaki/temakis |
| duplas | limited | 3 | `dupla de` | duplas | 2 | peça/peças |
| ceviche | limited | 2 | `` | ceviche | 1 | porção/porções |
| entradas | limited | 2 | `` | entrada | 1 | porção/porções |
| sobremesa | limited | 9 | `` | sobremesa | 1 | unidade/unidades |
| sunomono | unlimited | 2 | `` | null | 1 | porção/porções |
| quentes | unlimited | 3 | `` | null | 1 | porção/porções |
| hotsushi | unlimited | 3 | `hot` | null | 1 | peça/peças |
| hossomaki | unlimited | 4 | `hossomaki de` | null | 1 | peça/peças |
| uramaki | unlimited | 7 | `uramaki` | null | 1 | peça/peças |
| uramaki-especial | unlimited | 25 | `uramaki` | null | 1 | peça/peças |

Exceções:
- `sashimi-polvo`: quota `polvo`, pieces 10, unit fatia/fatias, `premiumOnly`.
- `jow-gunkan-{shimeji,shitaki,ebi,brie}`: quota `gunkan`, unit peça/peças, `premiumOnly`, `spoken` = nome em minúsculas.
- `entradas-shimeji-e-shitaki`: `freeInPremium`.
- `spoken` explícito também onde `prefix + nome` repetiria palavra: `temaki do chef`, `temaki hot`, `cream jow`, `uramaki passione`, `hot casagrande`.
- `name` e `desc` copiam o cardápio (corrigindo "chesse" para "cheese"). Itens agrupados numa linha ("Kani / Atum / Salmão") viram itens separados, com a descrição da categoria.
- `note`: a regra em uma frase (ex.: sashimi "1 pedido = 5 sashimis. Por pessoa: 1 de sashimi ou carpaccio.").

- [ ] **Step 1: Write the failing tests** (`tests/menu.test.js`)
  - `'ordem, grupos e contagem por categoria'`: `CATEGORIES.map(c => [c.id, c.group, c.items.length])` é igual à tabela.
  - `'ids únicos e todo item tem nome e descrição'`: `ITEMS_BY_ID.size === 115`; `name` e `desc` não vazios.
  - `'exceções'`: `sashimi-polvo` tem quota `polvo`, pieces 10, premiumOnly; exatamente 4 itens com quota `gunkan`; `entradas-shimeji-e-shitaki.freeInPremium === true`; carpaccios com quota `sashimi` e pieces 8.
- [ ] **Step 2:** `npm test` → FAIL (módulo não existe)
- [ ] **Step 3:** Escrever `app/js/menu.js`
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** Conferir item por item contra as 5 fotos
- [ ] **Step 6:** `git init && git add package.json .gitignore app tests docs && git commit -m "feat: cardápio em dados"`

### Task 2: Regras do pedido

**Files:**
- Create: `app/js/rules.js`, `tests/rules.test.js`

**Interfaces:**
- Consumes: `CATEGORIES`, `ITEMS_BY_ID`
- Produces:
  - `Order = {people:number, premium:boolean, items:{[itemId]:number}}`
  - `newOrder(people = 2, premium = false): Order`
  - `setPeople(order, value): Order` (inteiro de 1 a 50; inválido vira 1)
  - `setQty(order, itemId, qty): Order` (nunca negativo; zero remove a chave)
  - `effectiveQuota(item, premium): string|null`
  - `limitFor(quotaId, people, premium): number`
  - `quotaStatus(order): {[quotaId]: {used, limit, over:boolean}}` (todas as quotas visíveis, mesmo com 0)
  - `visibleCategories(group, premium): Category[]`
  - `summary(order): {categoryName, lines:{text, detail}[]}[]`

Limites: `sashimi, jow, nigiri, temaki, duplas, ceviche, entrada, sobremesa` = 1 × pessoas; `gunkan` = 4 × pessoas; `polvo` = 1 (mesa). `polvo` e `gunkan` só existem no Premium.

Linhas do resumo: com quota, ou `freeInPremium`, `text = "<qty> <spoken>"`; ilimitados, `text = <spoken>`. `detail = "<qty*pieces> <unit>"`. `spoken = item.spoken ?? (prefix + ' ' + name.toLowerCase()).trim()`.

- [ ] **Step 1: Write the failing tests**
  - `'2 pessoas: 2 pedidos por categoria limitada'`: `limitFor(q, 2, false) === 2` para as oito quotas.
  - `'sashimi e carpaccio dividem o limite'`: 2 pessoas, `sashimi-salmao`=1 e `carpaccio-salmao`=1 → `{used:2, limit:2, over:false}`; mais 1 → `over:true`.
  - `'fala do garçom'`: linhas `{text:'1 sashimi de salmão selado', detail:'5 sashimis'}`, `{text:'1 jow de salmão', detail:'2 jows'}`, `{text:'uramaki filadélfia', detail:'8 peças'}`.
  - `'premium desligado esconde e não conta'`: com polvo e gunkan escolhidos, `premium:false` → fora de `visibleCategories`, `quotaStatus` e `summary`; `items` preservados; religando, voltam.
  - `'gunkan e polvo no premium'`: 2 pessoas → limites 8 e 1; gunkan não conta em `jow`.
  - `'shimeji livre no premium'`: normal conta em `entrada`; Premium não conta e continua no resumo.
  - `'item desconhecido é ignorado'`: `items:{'nao-existe':3}` → `summary` `[]`, sem erro.
  - `'pessoas e quantidades inválidas'`: `setPeople` com `0`, `-1`, `''`, `2.7` → `1,1,1,2`; `setQty(-1)` remove.
  - `'mudar pessoas mantém itens'`.
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** Implementar `app/js/rules.js` (funções puras, sem mutar a entrada)
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** `git add app/js/rules.js tests/rules.test.js && git commit -m "feat: regras de limite e resumo"`

### Task 3: Pedidos salvos

**Files:**
- Create: `app/js/storage.js`, `tests/storage.test.js`

**Interfaces:**
- Consumes: `Order`
- Produces:
  - `State = {saved: SavedOrder[], draft: Draft|null}`; `SavedOrder = Order & {id, name}`; `Draft = {order: Order, savedId: string|null}`
  - `loadState(storage): State` e `persist(storage, state): boolean` (chave `pedido-sushi:v1`; nunca lançam)
  - `saveOrder(state, name, order, id = null): {state, id} | null` (nome aparado; vazio → `null`; mesmo `id`, ou mesmo nome sem diferenciar maiúsculas, atualiza)
  - `deleteOrder(state, id): State`

- [ ] **Step 1: Write the failing tests** com um `storage` falso em memória
  - `'salva e recarrega "Filipe + Gabi" igual'`
  - `'nome vazio é recusado'`: `'   '` → `null`
  - `'nome repetido atualiza'`: salvar `'Filipe + Gabi'` e `'filipe + gabi'` → 1 pedido
  - `'salvar como novo não altera o original'`
  - `'excluir'`
  - `'JSON corrompido ou formato errado'`: `'{'`, `'null'`, `'{"saved":5}'` → `{saved:[], draft:null}`
  - `'armazenamento que lança'`: `loadState` devolve vazio, `persist` devolve `false`
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** Implementar
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** `git add app/js/storage.js tests/storage.test.js && git commit -m "feat: pedidos salvos"`

### Task 4: Telas

**Files:**
- Create: `app/index.html`, `app/style.css`, `app/js/app.js`

**Interfaces:**
- Consumes: tudo das Tasks 1 a 3

Telas e navegação por hash (`#inicio`, `#mesa`, `#limitados`, `#ilimitados`, `#resumo`), para o botão voltar do Android funcionar:
- **Início:** "Novo pedido"; lista de salvos (nome, pessoas), tocar abre o Resumo; excluir pede confirmação; "Continuar pedido" se houver rascunho.
- **Mesa:** `[-] pessoas [+]`, chave "Rodízio Premium", botão "Escolher limitados".
- **Limitados / Ilimitados:** categorias com cabeçalho fixo e contador "1 de 2 pedidos" (vermelho se passar); item com nome, descrição, `[-] n [+]` (alvos de 44px); atalhos para pular entre categorias; botão fixo embaixo para avançar. Tocar em +/- não pode rolar a tela.
- **Resumo:** pessoas e Premium, linhas de `summary` em letra grande, aviso dos limites estourados, "Ajustar limitados", "Ajustar ilimitados", "Mudar pessoas". Sem pedido salvo aberto: campo de nome + "Salvar". Com um aberto: "Atualizar este" e "Salvar como novo". Se `persist` falhar, avisar "Não foi possível salvar neste aparelho".

Toda mudança no pedido grava o rascunho. Visual: seguir a skill `frontend-design`; tema escuro, legível em restaurante, largura de celular (360px).

- [ ] **Step 1:** Implementar as três peças
- [ ] **Step 2:** Servir (`python3 -m http.server 8137 --directory app`) e, no navegador a 360×780, percorrer: 2 pessoas → 1 sashimi de salmão selado + 1 jow de salmão → uramaki filadélfia 8 → resumo → salvar "Filipe + Gabi" → recarregar → abrir. Esperado: as três linhas do teste `'fala do garçom'`
- [ ] **Step 3:** No navegador: estourar um limite (vermelho), alternar Premium, usar o voltar, excluir; console sem erros
- [ ] **Step 4:** `git add app && git commit -m "feat: telas do pedido"`

### Task 5: Instalável e sem internet

**Files:**
- Create: `app/manifest.webmanifest`, `app/sw.js`, `app/icon-192.png`, `app/icon-512.png`, `tests/sw.test.js`, `README.md`
- Modify: `app/index.html` (link do manifest), `app/js/app.js` (registro do service worker)

**Interfaces:**
- Produces: `sw.js` com `CACHE = 'pedido-sushi-v1'` e `ASSETS` (todos os arquivos do app, caminhos relativos); responde do cache e atualiza em segundo plano (stale-while-revalidate), buscando com `cache: 'no-cache'`.

- [ ] **Step 1: Write the failing test** `'ASSETS cobre todos os arquivos do app'`: ler `app/sw.js` como texto; cada arquivo sob `app/` (menos `sw.js`) aparece em `ASSETS`, e cada entrada de `ASSETS` existe (`'./'` incluído).
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** Criar manifest (`display: standalone`, `start_url: "./"`), ícones originais e `sw.js`
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** No navegador: carregar, parar o servidor, recarregar → app abre. Religar, mudar um texto, recarregar duas vezes → texto novo aparece
- [ ] **Step 6:** `README.md`: como rodar, testar, atualizar o cardápio e publicar (só a pasta `app/`)
- [ ] **Step 7:** `git add app tests README.md && git commit -m "feat: instalável e offline"`

**Depois:** instalar no celular exige HTTPS, então depende de publicar no GitHub Pages, com autorização.

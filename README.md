# Pedido Sushi

App para montar o pedido do rodízio: calcula os limites por pessoa, salva pedidos com nome
e funciona sem internet depois do primeiro acesso.

## Rodar no computador
    python3 -m http.server 8137 --directory app
Abrir <http://localhost:8137>.

## Testar
    npm test

## Atualizar o cardápio
Editar `app/js/menu.js` e ajustar as contagens em `tests/menu.test.js`.
O app instalado mostra a versão nova na segunda abertura com internet.
Arquivo novo em `app/` também precisa entrar em `ASSETS`, no `app/sw.js`.

## Publicar no GitHub Pages
Só a pasta `app/` precisa ir para o ar. No GitHub Pages, use uma GitHub Action
que envie `app/` (a publicação direta por branch só aceita a raiz ou `docs/`).
Instalar no celular exige HTTPS, que o Pages já fornece: abra o link e escolha
"Adicionar à tela inicial".

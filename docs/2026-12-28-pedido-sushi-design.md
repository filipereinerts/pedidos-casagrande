# Pedido Sushi: desenho do app

## Por que
Anotar o pedido do rodízio é sempre um problema, tanto em casal quanto em grupo grande.
O app precisa deixar rápido montar o pedido, acertar a quantidade dos limitados e
reaproveitar pedidos que se repetem (ex.: "Filipe + Gabi").

## Objetivos
- Informar a quantidade de pessoas e calcular o limite dos itens limitados.
- Escolher primeiro os limitados e depois os ilimitados.
- Mostrar nome e descrição de cada item.
- Salvar um pedido com nome, abrir, ajustar e excluir.
- Funcionar em um celular só, sem internet depois do primeiro acesso.

## Fora do escopo
Vários celulares sincronizados, login, preços e conta, envio do pedido ao restaurante,
controle de rodadas, edição do cardápio pelo app.

O que faria o app falhar: ser mais lento que anotar no papel, ou calcular o limite errado
(o restaurante cobra por peça desperdiçada).

## Telas
1. **Início:** pedidos salvos e botão "Novo pedido".
2. **Mesa:** quantidade de pessoas e chave "Rodízio Premium".
3. **Limitados:** por categoria, com contador no topo de cada uma.
4. **Ilimitados:** mesma lista, sem limite.
5. **Resumo:** só o que foi escolhido, agrupado por categoria, em letra grande para ler
   ao garçom. Daqui se volta para ajustar ou se salva com um nome.

```
 Jow / Gunkan                  1 de 2 pedidos
 ─────────────────────────────────────────────
 Salmão                             [-] 1 [+]
 1 pedido = 2 jows

 Mauy                               [-] 0 [+]
 Salmão batido, cebolinha na base de arroz,
 cream cheese, envolto com salmão braseado
 c/ maracujá
```

No Resumo, cada linha sai como se fala ao garçom, com o total de peças:

```
 1 sashimi de salmão selado      (5 sashimis)
 1 jow de salmão                 (2 jows)
```

## Regras dos limitados
Os limitados são contados em **pedidos**, não em peças. O limite é da categoria inteira
(somando os sabores).

| Categoria | 1 pedido | Pedidos por pessoa |
|---|---|---|
| Sashimi ou Carpaccio | 5 sashimis ou 8 carpaccios | 1 (um ou outro) |
| Jow / Gunkan | 2 peças | 1 |
| Nigiri | 2 peças | 1 |
| Temaki | 1 peça | 1 |
| Duplas | 1 dupla | 1 |
| Ceviche | 1 porção | 1 |
| Entradas quentes | 1 porção | 1 |
| Sobremesa | 1 unidade | 1 |

- O carpaccio de peixe branco não informa a quantidade no cardápio; também conta como 8.
- Passar do limite mostra um aviso em vermelho, mas não bloqueia.

### Premium
- Polvo e os quatro Gunkan marcados "Premium" só aparecem com a chave ligada.
- Polvo: 1 pedido de 10 unidades para a mesa, fora da conta do sashimi.
- Gunkan Premium: até 4 duplas por pessoa, fora da conta do Jow.
- Shimeji e Shitaki (entrada): sem limite no Premium; no normal, conta como entrada quente.

## Ilimitados
Sunomono, Pratos quentes, Hotsushi, Hossomaki, Uramaki e Uramaki especial. Contagem em porções
para sunomono, batata e harumaki, e em peças para o restante, de 1 em 1.

## Pedidos salvos
- Guardam nome, pessoas, Premium e itens com quantidades.
- Abrir um pedido salvo vai direto ao Resumo, pronto para usar ou ajustar.
- Mudar o número de pessoas mantém as quantidades e recalcula os limites.
- Alterações só mudam o padrão salvo se você tocar em "Salvar"; dá para
  "Atualizar este" ou "Salvar como novo".
- O pedido em andamento é guardado sozinho, para não se perder ao fechar o app.

## Caminhos considerados
| Opção | Troca |
|---|---|
| **A. App web instalável (escolhida)** | Precisa de hospedagem pública; serve em qualquer celular |
| B. App Android (Flutter) | Mais trabalho para gerar e atualizar; não roda em iPhone |
| C. Arquivo HTML | Sem hospedagem, mas ruim de abrir e pode perder os pedidos |

Também foi escolhido usar **um celular só**, em vez de cada um no seu.

## Como será feito (decisões minhas)
- HTML, CSS e JavaScript puros, sem etapa de build, com manifest e service worker.
- Cardápio num arquivo de dados separado, transcrito das 5 fotos. Itens agrupados como
  "Kani / Atum / Salmão" viram itens separados, com a descrição da categoria.
- Pedidos salvos no armazenamento do próprio navegador.
- Nome "Pedido Sushi", sem a marca do restaurante e sem as fotos do cardápio.
- Publicação no GitHub Pages só depois de você testar e autorizar.

## Como conferir que está certo
- Para 2 pessoas: 2 pedidos em cada categoria limitada (ex.: 2 de sashimi = 10 sashimis,
  ou 1 de sashimi + 1 de carpaccio = 5 sashimis e 8 carpaccios).
- Salvar "Filipe + Gabi", fechar o app, reabrir e encontrar o pedido igual.
- Abrir e usar em modo avião.
- Conferir o cardápio transcrito contra as fotos.

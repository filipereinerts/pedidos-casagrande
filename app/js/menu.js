// Cardápio do rodízio, transcrito das fotos. Para atualizar, edite só este arquivo.

const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const PECA = ['peça', 'peças'];
const PORCAO = ['porção', 'porções'];

// Cada linha de `rows` é [nome, descrição, extras]. Extras sobrepõem os padrões da categoria.
function category(id, name, group, { prefix = '', note, quota = null, pieces = 1, unit }, rows) {
  const items = rows.map(([itemName, desc, extra = {}]) => ({
    id: `${id}-${slug(itemName)}`, name: itemName, desc, quota, pieces, unit, ...extra,
  }));
  return { id, name, group, prefix, note, items };
}

// Itens que o cardápio lista juntos numa linha e compartilham a descrição.
const same = (names, desc) => names.map(n => [n, typeof desc === 'function' ? desc(n) : desc]);

const gunkan = (name, desc) => [name, desc,
  { quota: 'gunkan', unit: PECA, premiumOnly: true, spoken: name.toLowerCase() }];

export const CATEGORIES = [
  category('sashimi', 'Sashimi', 'limited', {
    prefix: 'sashimi de', quota: 'sashimi', pieces: 5, unit: ['sashimi', 'sashimis'],
    note: '1 pedido = 5 sashimis. Por pessoa: 1 de sashimi ou de carpaccio.',
  }, [
    ...same(['Kani', 'Peixe branco', 'Atum', 'Salmão', 'Salmão selado', 'Salmão Black'],
      'Fatias de peixe ao corte da casa.'),
    ['Polvo', 'Lâminas de polvo, limitadas a 10 unidades (Premium).',
      { quota: 'polvo', pieces: 10, unit: ['fatia', 'fatias'], premiumOnly: true }],
    ['Atum Especial', 'Lâminas de atum selado, molho ponzu com maionese sriracha e cebolinha.'],
    ['Salmão especial', 'Lâminas de salmão selado com molho de ostras e crispy de alho poró.'],
    ['Salmão do cheff', 'Lâminas de salmão selado com molho de maracujá.'],
    ['Salmão Crispy', 'Lâminas de salmão, molho tarê e crispy de couve.'],
    ['Salmão Chilli', 'Lâminas de salmão, molho sweet chilli e crispy de couve.'],
    ['Salmão Croc', 'Lâminas de salmão, molho sweet chilli, molho especial e farofa crocante.'],
    ['Salmão Red', 'Lâminas de salmão, geleia de frutas vermelhas e massa de harumaki.'],
    ['Salmão Tropical', 'Lâminas de salmão, azeite trufado, raspas de limão siciliano, flor de sal e ovas.'],
  ]),

  category('carpaccio', 'Carpaccio', 'limited', {
    quota: 'sashimi', pieces: 8, unit: ['carpaccio', 'carpaccios'],
    note: '1 pedido = 8 carpaccios. Divide o limite com o sashimi.',
  }, [
    ['Carpaccio Salmão', '8 lâminas de salmão, molho ponzu e raspas de limão.'],
    ['Carpaccio Salmão Kyoto', '8 lâminas de salmão, crispy de harumaki, molho de pimenta biquinho e molho de ostra.'],
    ['Carpaccio Peixe Branco', 'Finas lâminas de peixe fresco com leite de tigre e limão.'],
  ]),

  category('jow', 'Jow / Gunkan', 'limited', {
    prefix: 'jow de', quota: 'jow', pieces: 2, unit: ['jow', 'jows'],
    note: '1 pedido = 2 peças. Por pessoa: 1 pedido.',
  }, [
    ...same(['Salmão', 'Selado', 'Camarão', 'Atum'], n => `Jow de ${n.toLowerCase()}.`),
    ['Mauy', 'Salmão batido, cebolinha na base de arroz, cream cheese e envolto com salmão braseado c/ maracujá.'],
    ['Salmão red', 'Salmão batido na base de arroz, cream cheese, envolto de salmão e calda de frutas vermelhas.'],
    ['Grelhado', 'Salmão grelhado com crispy de alho poró, envolto de salmão selado.'],
    ['Do Chef', 'Salmão selado com crispy de couve e sweet chilli, envolto com salmão.', { spoken: 'jow do chef' }],
    ['Crispy', 'Salmão, crispy de couve, envolto com salmão e molho tarê.'],
    ['Shimeji', 'Shimeji salteado na manteiga, molho tarê, cebolinha, envolto com salmão.'],
    ['Shitake', 'Shitake salteado na manteiga, molho tarê, cebolinha, envolto com salmão.'],
    ['Mexican', 'Salmão, cream cheese, pimenta sriracha e doritos.'],
    ['New York', 'Salmão, molho de ostras, cebolinha, envolto com salmão.'],
    ['Cream Jow', 'Salmão, queijo brie, molho sweet chilli, envolto com salmão.', { spoken: 'cream jow' }],
    ['Passione', 'Salmão batido, base de arroz, envolto com salmão e molho picante.'],
    ['Ebi Black', 'Camarão batido na base de arroz, envolto de lâmina de salmão, molho black e crispy de alho poró.'],
    gunkan('Gunkan Shimeji', 'Salmão, shimeji, molho tarê e cebolinha.'),
    gunkan('Gunkan Shitaki', 'Salmão, shitaki, molho tarê e cebolinha.'),
    gunkan('Gunkan Ebi', 'Camarão e salmão, molho sweet chilli, tarê e crispy de alho poró.'),
    gunkan('Gunkan Brie', 'Salmão selado, queijo brie, mel, azeite trufado e limão siciliano.'),
  ]),

  category('nigiri', 'Nigiri', 'limited', {
    prefix: 'nigiri de', quota: 'nigiri', pieces: 2, unit: ['nigiri', 'nigiris'],
    note: '1 pedido = 2 peças. Por pessoa: 1 pedido.',
  }, [
    ...same(['Kani', 'Skin', 'Atum', 'Salmão', 'Salmão selado'], 'Bolinho de arroz coberto com peixe.'),
    ['Salmão do Chef', 'Salmão selado com molho sweet chilli e crispy de couve.'],
    ['Salmão Especial', 'Salmão selado com molho de ostras e crispy de alho poró.'],
    ['Atum Especial', 'Atum com maionese da casa, ovas e raspas de limão siciliano.'],
    ['Salmão da Casa', 'Salmão selado com raspas de limão e azeite trufado.'],
  ]),

  category('temaki', 'Temaki', 'limited', {
    prefix: 'temaki de', quota: 'temaki', unit: ['temaki', 'temakis'],
    note: '1 pedido = 1 temaki. Por pessoa: 1.',
  }, [
    ...same(['Skin', 'Atum', 'Filadélfia'], 'Cone de alga, arroz, cream cheese e recheio.'),
    ['Salmão Especial', 'Salmão, molho de ostras, cream cheese e cebolinha.'],
    ['Temaki do Chef', 'Salmão grelhado, cream cheese, crispy de alho poró e molho tarê.', { spoken: 'temaki do chef' }],
    ['Temaki Hot', 'Salmão grelhado, cream cheese, empanado na panko, finalizado com molho tarê e cebolinha.', { spoken: 'temaki hot' }],
    ['Camarão', 'Camarão, cream cheese, sweet chilli e cebolinha.'],
    ['Camarão Hot', 'Camarão, cream cheese, empanado na panko, finalizado com molho tarê e cebolinha.'],
  ]),

  category('duplas', 'Duplas', 'limited', {
    prefix: 'dupla de', quota: 'duplas', pieces: 2, unit: PECA,
    note: '1 pedido = 1 dupla. Por pessoa: 1.',
  }, [
    ['Baterá Salmão', 'Base de arroz, salmão batido com cream cheese e finalizado com cebolinha.'],
    ['Baterá Fusion', 'Base de arroz, salmão batido e queijo selado, finalizado com tarê e cebolinha.'],
    ['Toast de Salmão', 'Massa de harumaki, servido com patê de salmão, finalizado com cebola roxa e molho do chef.'],
  ]),

  category('ceviche', 'Ceviche', 'limited', {
    quota: 'ceviche', unit: PORCAO, note: 'Por pessoa: 1.',
  }, [
    ['Ceviche', 'Cubos de peixes variados, kani, pepino, cebola roxa, pimenta dedo de moça e leite de tigre.'],
    ['Ceviche Especial', 'Cubos de peixes variados, kani, pepino, cebola roxa, pimenta dedo de moça, leite de tigre, tempero do chef e crispy de couve.'],
  ]),

  category('entradas', 'Entradas quentes', 'limited', {
    quota: 'entrada', unit: PORCAO, note: 'Por pessoa: 1 porção.',
  }, [
    ['Bolinho de salmão', 'Porção com 4 unidades.'],
    ['Shimeji e Shitaki', 'Porção de shimeji e shitaki na manteiga, finalizada com molho tarê e cebolinha. Livre no Premium.',
      { freeInPremium: true }],
  ]),

  category('sobremesa', 'Sobremesa', 'limited', {
    quota: 'sobremesa', unit: ['unidade', 'unidades'], note: 'Por pessoa: 1.',
  }, [
    ['Hot de morango', 'Morango com chocolate.'],
    ['Hot de banana', 'Banana com chocolate.'],
    ['Hot especial do chefe', 'Banana com sorvete de creme, leite condensado, leite ninho e ovomaltine.'],
    ['Hot Churros', 'Recheio de banana e doce de leite com canela.'],
    ['Harumaki Romeu e Julieta', 'Recheio de goiabada com requeijão, servido com sorvete de creme Nestlé.'],
    ['Romeu e Julieta', 'Uramaki de morango, goiabada e cream cheese.'],
    ['Banana empanada', 'Banana empanada com açúcar e canela, acompanha sorvete e doce de leite.'],
    ['Rolinho primavera', 'Banana com creme de avelã, acompanha sorvete de creme.'],
    ['Cream crunchy', 'Sorvete de creme Nestlé e ovomaltine.'],
  ]),

  category('sunomono', 'Sunomono', 'unlimited', { unit: PORCAO, note: 'À vontade.' }, [
    ['Sunomono Simples', 'Salada de pepino agridoce com gergelim torrado.'],
    ['Sunomono de Salmão', 'Salada de pepino com molho de ostras, cubos de salmão e gergelim torrado.'],
  ]),

  category('quentes', 'Pratos quentes', 'unlimited', { unit: PORCAO, note: 'À vontade.' },
    same(['Batata frita', 'Harumaki de Salmão', 'Harumaki de Queijo'], 'Prato quente.')),

  category('hotsushi', 'Hotsushi', 'unlimited', { prefix: 'hot', unit: PECA, note: 'À vontade.' }, [
    ...same(['Filadélfia', 'Camarão'], n => `Hot sushi de ${n.toLowerCase()}.`),
    ['Hot Casagrande', 'Salmão, cream cheese, coberto com salmão batido, crispy de couve e molho tarê.', { spoken: 'hot casagrande' }],
  ]),

  category('hossomaki', 'Hossomaki', 'unlimited', { prefix: 'hossomaki de', unit: PECA, note: 'À vontade.' },
    same(['Kani', 'Skin', 'Salmão', 'Atum'], 'Enrolado com alga por fora.')),

  category('uramaki', 'Uramaki', 'unlimited', { prefix: 'uramaki', unit: PECA, note: 'À vontade.' },
    same(['Filadélfia', 'Atum', 'Kani', 'Skin', 'Peixe branco', 'Camarão', 'Califórnia'],
      'Enrolado com arroz por fora, alga e recheio.')),

  category('uramaki-especial', 'Uramaki especial', 'unlimited', { prefix: 'uramaki', unit: PECA, note: 'À vontade.' }, [
    ['Filadélfia do chefe', 'Recheio de salmão e cream cheese. Por fora, sweet chilli e crispy de couve.'],
    ['Crispy', 'Recheio de salmão e cream cheese. Por fora, sweet chilli e crispy de alho poró.'],
    ['Tóquio', 'Recheio de salmão empanado e cream cheese. Por fora, molho tarê e crispy de alho poró.'],
    ['Grelhado', 'Recheio de salmão grelhado e cream cheese. Por fora, lâmina de salmão selado, maionese da casa, tarê e cebolinha.'],
    ['Salmão fusion', 'Recheio de salmão grelhado e cream cheese. Por fora, lâmina de queijo selado e molho tarê.'],
    ['Atum especial', 'Recheio de atum, cream cheese, molho de ostras e crispy de beterraba.'],
    ['Peixe branco tropical', 'Recheio de peixe branco e cream cheese. Por fora, raspas de limão siciliano.'],
    ['Mexican cream', 'Recheio de salmão empanado e cream cheese. Por fora, lâmina de salmão, molho tarê e doritos.'],
    ['New York', 'Recheio de salmão e cream cheese. Por fora, molho de ostras e cebolinha.'],
    ['Matsue', 'Recheio de salmão com cream cheese. Por fora, lâmina de salmão selado, molho tarê e cebolinha.'],
    ['Shiomi', 'Recheio de salmão com cream cheese. Por fora, lâmina de salmão selado, molho tarê e massa de harumaki.'],
    ['Camarão especial', 'Recheio de camarão e cream cheese. Por fora, sweet chilli e crispy de alho poró.'],
    ['Uramaki Passione', 'Recheio de salmão e camarão com cream cheese. Por fora, lâmina de salmão selado e molho picante.', { spoken: 'uramaki passione' }],
    ['Ebi Black', 'Recheio de camarão e cream cheese. Por fora, lâmina de salmão selado, molho black e crispy de alho poró.'],
    ['Minato', 'Recheio de camarão e cream cheese. Por fora, lâmina de salmão com molho especial e crispy de beterraba.'],
    ['Shitaki', 'Recheio de shitaki à base de manteiga, finalizado com molho tarê e cebolinha.'],
    ['Shimeji', 'Recheio de shimeji à base de manteiga, finalizado com molho tarê e cebolinha.'],
    ['Casagrande', 'Recheio de salmão grelhado e cream cheese. Por fora, lâmina de salmão e molho de maracujá.'],
    ['Salmão avocado', 'Recheio de abacate e cream cheese. Por fora, lâmina de salmão, molho especial e cebolinha.'],
    ['Tuna avocado', 'Recheio de atum e cream cheese. Por fora, lâmina de abacate e sweet chilli.'],
    ['Vegetariano', 'Recheio de tomate seco, rúcula e cream cheese.'],
    ['Atum crispy', 'Recheio de atum e cream cheese. Por fora, molho especial e crispy de alho poró.'],
    ['Niigata', 'Recheio de camarão e cream cheese. Por fora, lâmina de salmão, sweet chilli e crispy de batata doce.'],
    ['Amazon', 'Recheio de salmão e cream cheese. Por fora, envolto de salmão, molho especial e farofa crocante.'],
    ['Nagoya especial', 'Recheio de skin, pepino e cream cheese. Por fora, lâmina de salmão e molho especial.'],
  ]),
];

export const ITEMS_BY_ID = new Map(CATEGORIES.flatMap(c => c.items).map(i => [i.id, i]));

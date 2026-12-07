window.CAFE_OPTIONS = {
  sizes: {
    P: { label: 'Pequeno', ml: '100 ml (4 oz)', extra: 0 },
    M: { label: 'Médio', ml: '180 ml (6 oz)', extra: 2 },
    G: { label: 'Grande', ml: '240 ml (8 oz)', extra: 4 },
    X: { label: 'Extra', ml: '300–360 ml (10–12 oz)', extra: 6 }
  },
  cups: { kraft: 'Kraft', white: 'Branco' },
  lids: { black: 'Preta', white: 'Branca' },
  temps: { hot: 'Quente', iced: 'Gelado' },
  pack: { hot: 'Copo de papel kraft com tampa com bico', iced: 'Copo transparente com tampa bolha e canudo' },
  sugar: { none: 'Sem açúcar', white: 'Açúcar tradicional', sweetener: 'Adoçante', brown: 'Açúcar mascavo' },
  milk: { integral: ['Integral', 0], desnatado: ['Desnatado', 0], vegetal: ['Vegetal', 3] },
  cats: { quentes: 'Cafés quentes', gelados: 'Cafés gelados', cappuccinos: 'Cappuccinos', lattes: 'Lattes', expressos: 'Expressos', especiais: 'Chocolates e especiais' }
};
// sizes: tamanhos permitidos por temperatura. Ausente = temperatura indisponível. milk:false = sem opção de leite.
window.CAFE_CATALOG = [
  { id: '1', name: 'Espresso Premium', cats: ['quentes', 'expressos'], price: 12.9, color: '#3b2314', sizes: { hot: ['P'] }, milk: false,
    ingredients: 'Blend arábica, água filtrada', traits: ['Intenso', 'Notas de chocolate', 'Final de caramelo'],
    desc: 'Extração curta e encorpada, com crema espessa e notas de chocolate e caramelo. Para quem gosta de sabor robusto em poucos goles.' },
  { id: '2', name: 'Cappuccino Cremoso', cats: ['quentes', 'cappuccinos'], price: 15.9, color: '#a9744a', sizes: { hot: ['M', 'G'] }, milk: true,
    ingredients: 'Espresso, leite vaporizado, espuma, canela, chocolate', traits: ['Cremoso', 'Suave', 'Aroma de canela'],
    desc: 'Espresso suave com leite vaporizado e espuma aveludada, finalizado com canela e chocolate. Equilíbrio entre café e doçura.' },
  { id: '3', name: 'Latte Macchiato', cats: ['quentes', 'gelados', 'lattes'], price: 16.5, color: '#c9a27a', sizes: { hot: ['G'], iced: ['X'] }, milk: true,
    ingredients: 'Leite vaporizado, espresso', traits: ['Leve', 'Camadas visíveis', 'Muito leite'],
    desc: 'Leite macio com um toque de espresso derramado por cima, formando camadas. Sabor leve e adocicado, disponível quente ou gelado.' },
  { id: '4', name: 'Iced Coffee Caramelo', cats: ['gelados'], price: 18.9, color: '#8a5a34', sizes: { iced: ['X'] }, milk: true,
    ingredients: 'Café gelado, calda de caramelo, leite, gelo', traits: ['Refrescante', 'Adocicado', 'Servido com gelo'],
    desc: 'Café gelado com calda de caramelo e leite, servido sobre gelo em copo transparente. Doce e refrescante.' },
  { id: '5', name: 'Mocha Chocolate', cats: ['quentes', 'especiais'], price: 17.5, color: '#4a2c20', sizes: { hot: ['G'] }, milk: true,
    ingredients: 'Espresso, chocolate, leite vaporizado', traits: ['Achocolatado', 'Encorpado', 'Reconfortante'],
    desc: 'Espresso com chocolate e leite vaporizado. Encorpado, achocolatado e reconfortante, ótimo em dias frios.' },
  { id: '6', name: 'Café Especial Coado', cats: ['quentes'], price: 14.9, color: '#5a3825', sizes: { hot: ['M', 'G'] }, milk: false,
    ingredients: 'Grãos especiais, água filtrada', traits: ['Complexo', 'Aroma intenso', 'Método Chemex'],
    desc: 'Grãos especiais preparados no método Chemex, com sabores complexos, acidez delicada e aroma intenso.' }
];

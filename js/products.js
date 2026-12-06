/* =========================================================
   CATÁLOGO — edite aqui seus produtos.
   Marcas/modelos abaixo são EXEMPLOS (fictícios): troque pelos seus.
   price      = preço normal (cartão)
   oldPrice   = preço "de" (opcional, aparece riscado)
   puffs, ml, nicotine (mg/ml), tipoSabor = filtros
   colors     = cores da ilustração do produto (até trocar por foto real)
   image      = caminho de uma foto real (opcional). Ex: "assets/produtos/x.webp"
   ========================================================= */

const STORE = {
  name: "Vapor do Bom",
  whatsapp: "5511999999999",          // <-- seu WhatsApp com DDI+DDD, só números
  email: "contato@vapordobom.com.br",
  city: "São Paulo/SP",
  hours: "Segunda a sábado, das 09h às 20h",
  pixDiscount: 0.05,                   // 5% no Pix
  maxInstallments: 4,                  // parcelas sem juros
  minInstallment: 20,                  // parcela mínima em R$
  freeShippingFrom: 299,
  topbar: "Entrega no mesmo dia em São Paulo • Pedidos aprovados até 15h30"
};

const CATEGORIES = [
  { slug: "pod-descartavel", name: "Pod Descartável", desc: "Pronto para usar, sem recarga e sem manutenção." },
  { slug: "pod-recarregavel", name: "Pod Recarregável", desc: "Bateria recarregável e refis com troca rápida." },
  { slug: "refil", name: "Refis e Cartuchos", desc: "Cartuchos compatíveis para seu pod." },
  { slug: "juice", name: "Juices Nic Salt", desc: "Líquidos com sal de nicotina." },
  { slug: "acessorios", name: "Acessórios", desc: "Carregadores, cases e mais." }
];

const PUFF_RANGES = [
  { id: "ate10", label: "Até 10.000", min: 0, max: 10000 },
  { id: "10a20", label: "10.001 a 20.000", min: 10001, max: 20000 },
  { id: "20a30", label: "20.001 a 30.000", min: 20001, max: 30000 },
  { id: "30a40", label: "30.001 a 40.000", min: 30001, max: 40000 },
  { id: "acima40", label: "Acima de 40.000", min: 40001, max: Infinity }
];

const C = { // paletas para ilustração
  roxo: ["#8618DC", "#D51AF0"], ciano: ["#00B9F5", "#8618DC"], sol: ["#FFD600", "#FF7900"],
  rosa: ["#FF477E", "#D51AF0"], gelo: ["#E5D5FA", "#00B9F5"], fogo: ["#FF7900", "#FF477E"],
  noite: ["#3a1f5c", "#8618DC"], menta: ["#00e0b0", "#00B9F5"], uva: ["#5b1fa8", "#D51AF0"]
};

const PRODUCTS = [
  { id: 1, brand: "Nebula", name: "Nebula Ultra 40K", category: "pod-descartavel", puffs: 40000, ml: 24, nicotine: 50, price: 169.9, oldPrice: 189.9, rating: 4.8, reviews: 112, badge: "Mais vendido", colors: C.roxo, tipoSabor: ["Frutado", "Ice"], flavors: ["Grape Ice", "Watermelon Ice", "Strawberry Kiwi", "Blue Razz Ice", "Mango Ice"], screen: true },
  { id: 2, brand: "Nebula", name: "Nebula Mini 10K", category: "pod-descartavel", puffs: 10000, ml: 14, nicotine: 50, price: 109.9, rating: 4.6, reviews: 78, colors: C.uva, tipoSabor: ["Frutado", "Ice"], flavors: ["Grape Ice", "Peach Ice", "Menta"] },
  { id: 3, brand: "Volt", name: "Volt Turbo 35K Dual Mesh", category: "pod-descartavel", puffs: 35000, ml: 22, nicotine: 50, price: 159.9, rating: 4.7, reviews: 64, badge: "Lançamento", colors: C.ciano, tipoSabor: ["Frutado", "Ice", "Mentolado"], flavors: ["Blue Ice", "Cool Mint", "Lime Ice", "Pineapple Ice"], screen: true },
  { id: 4, brand: "Volt", name: "Volt Slim 8K", category: "pod-descartavel", puffs: 8000, ml: 14, nicotine: 50, price: 99.9, oldPrice: 119.9, rating: 4.4, reviews: 41, colors: C.gelo, tipoSabor: ["Mentolado", "Ice"], flavors: ["Cool Mint", "Menthol", "Ice Mint"] },
  { id: 5, brand: "Aurora", name: "Aurora Glow 30K", category: "pod-descartavel", puffs: 30000, ml: 20, nicotine: 50, price: 149.9, rating: 4.5, reviews: 37, colors: C.rosa, tipoSabor: ["Frutado", "Doce e Sobremesa"], flavors: ["Strawberry Banana", "Pink Lemonade", "Cherry Cola", "Peach Mango"] },
  { id: 6, brand: "Aurora", name: "Aurora Pocket 1.500", category: "pod-descartavel", puffs: 1500, ml: 5, nicotine: 50, price: 29.9, rating: 4.2, reviews: 88, colors: C.fogo, tipoSabor: ["Frutado", "Ice"], flavors: ["Lychee Ice", "Watermelon", "Mango", "Grape"] },
  { id: 7, brand: "Kairo", name: "Kairo Max 20K", category: "pod-descartavel", puffs: 20000, ml: 18, nicotine: 50, price: 139.9, rating: 4.6, reviews: 52, colors: C.sol, tipoSabor: ["Frutado", "Bebida"], flavors: ["Passion Fruit", "Energy Drink", "Pineapple Coconut"] },
  { id: 8, brand: "Kairo", name: "Kairo Go 800", category: "pod-descartavel", puffs: 800, ml: 3, nicotine: 20, price: 34.9, rating: 4.0, reviews: 19, colors: C.menta, tipoSabor: ["Mentolado"], flavors: ["Spearmint", "Menthol"] },
  { id: 9, brand: "Orbit", name: "Orbit Pro 50K Display", category: "pod-descartavel", puffs: 50000, ml: 28, nicotine: 50, price: 199.9, oldPrice: 229.9, rating: 4.9, reviews: 23, badge: "Premium", colors: C.noite, tipoSabor: ["Frutado", "Ice", "Bebida"], flavors: ["Blueberry Ice", "Mixed Berries", "Cola Ice", "Grape Ice"], screen: true },
  { id: 10, brand: "Orbit", name: "Orbit Classic 16K", category: "pod-descartavel", puffs: 16000, ml: 16, nicotine: 35, price: 129.9, rating: 4.3, reviews: 30, colors: C.ciano, tipoSabor: ["Tabaco", "Doce e Sobremesa"], flavors: ["Classic Tobacco", "Vanilla Tobacco", "Caramel"] },
  { id: 11, brand: "Nebula", name: "Nebula Ice 25K", category: "pod-descartavel", puffs: 25000, ml: 18, nicotine: 50, price: 144.9, rating: 4.5, reviews: 46, colors: C.gelo, tipoSabor: ["Ice", "Frutado"], flavors: ["Ice Watermelon", "Ice Lemon", "Ice Grape"] },
  { id: 12, brand: "Volt", name: "Volt Flow 3.500", category: "pod-descartavel", puffs: 3500, ml: 8, nicotine: 50, price: 59.9, oldPrice: 69.9, rating: 4.1, reviews: 27, colors: C.fogo, tipoSabor: ["Frutado"], flavors: ["Orange Soda", "Peach", "Guava"] },
  { id: 13, brand: "Aurora", name: "Aurora Dream 12K", category: "pod-descartavel", puffs: 12000, ml: 14, nicotine: 50, price: 119.9, rating: 4.4, reviews: 33, colors: C.uva, tipoSabor: ["Doce e Sobremesa"], flavors: ["Cotton Candy", "Blueberry Cheesecake", "Strawberry Cream"] },
  { id: 14, brand: "Kairo", name: "Kairo Fusion 45K", category: "pod-descartavel", puffs: 45000, ml: 26, nicotine: 50, price: 189.9, rating: 4.7, reviews: 15, badge: "Lançamento", colors: C.sol, tipoSabor: ["Frutado", "Ice"], flavors: ["Mango Peach Ice", "Kiwi Passion", "Tropical Ice"], screen: true },
  { id: 15, brand: "Orbit", name: "Orbit Lite 7K", category: "pod-descartavel", puffs: 7000, ml: 12, nicotine: 50, price: 89.9, rating: 4.2, reviews: 21, colors: C.rosa, tipoSabor: ["Frutado", "Ice"], flavors: ["Cherry Ice", "Raspberry", "Grape"] },
  { id: 16, brand: "Nebula", name: "Nebula Mint 2.500", category: "pod-descartavel", puffs: 2500, ml: 6, nicotine: 20, price: 44.9, rating: 4.0, reviews: 12, colors: C.menta, tipoSabor: ["Mentolado", "Ice"], flavors: ["Double Mint", "Ice Mint"] },

  { id: 30, brand: "Volt", name: "Volt Kit Recarregável X", category: "pod-recarregavel", puffs: 0, ml: 2, nicotine: 0, price: 179.9, rating: 4.6, reviews: 40, colors: C.noite, tipoSabor: [], flavors: ["Preto", "Roxo", "Azul"], variantLabel: "Cor" },
  { id: 31, brand: "Nebula", name: "Nebula Kit Pod Recarregável", category: "pod-recarregavel", puffs: 0, ml: 2, nicotine: 0, price: 149.9, oldPrice: 169.9, rating: 4.5, reviews: 28, colors: C.roxo, tipoSabor: [], flavors: ["Grafite", "Roxo Neon"], variantLabel: "Cor" },
  { id: 40, brand: "Volt", name: "Refil Volt X 10K", category: "refil", puffs: 10000, ml: 12, nicotine: 50, price: 79.9, rating: 4.4, reviews: 55, colors: C.ciano, tipoSabor: ["Frutado", "Ice"], flavors: ["Blue Ice", "Grape Ice", "Lime"] },
  { id: 41, brand: "Nebula", name: "Refil Nebula Pod 8K", category: "refil", puffs: 8000, ml: 10, nicotine: 50, price: 69.9, rating: 4.3, reviews: 31, colors: C.uva, tipoSabor: ["Frutado"], flavors: ["Grape", "Peach", "Watermelon"] },
  { id: 50, brand: "Aurora", name: "Juice Aurora Salt 30ml", category: "juice", puffs: 0, ml: 30, nicotine: 35, price: 54.9, rating: 4.5, reviews: 22, colors: C.rosa, tipoSabor: ["Frutado", "Ice"], flavors: ["Strawberry Ice", "Grape Ice", "Mango"], kind: "bottle" },
  { id: 51, brand: "Kairo", name: "Juice Kairo Salt 30ml", category: "juice", puffs: 0, ml: 30, nicotine: 50, price: 59.9, rating: 4.4, reviews: 18, colors: C.sol, tipoSabor: ["Frutado", "Bebida"], flavors: ["Passion Fruit", "Energy"], kind: "bottle" },
  { id: 60, brand: "Vapor do Bom", name: "Case Protetor Silicone", category: "acessorios", puffs: 0, ml: 0, nicotine: 0, price: 24.9, rating: 4.2, reviews: 9, colors: C.noite, tipoSabor: [], flavors: ["Preto", "Roxo", "Lilás"], variantLabel: "Cor", kind: "case" },
  { id: 61, brand: "Vapor do Bom", name: "Cabo Carregador USB-C Turbo", category: "acessorios", puffs: 0, ml: 0, nicotine: 0, price: 29.9, rating: 4.6, reviews: 14, colors: C.ciano, tipoSabor: [], flavors: ["1 metro"], variantLabel: "Tamanho", kind: "cable" }
];

PRODUCTS.forEach(p => {
  p.slug = (p.name).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
});

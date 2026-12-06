/* =========================================================
   CONFIGURAÇÃO DA LOJA — edite aqui.
   O catálogo (produtos, preços, fotos) fica em js/catalog.js
   e é gerado automaticamente a partir do WooCommerce.
   ========================================================= */
const STORE = {
  name: "Vapor do Bom",
  whatsapp: "5511994328433",           // WhatsApp com DDI+DDD, só números
  email: "contato@vapordobom.com.br",
  city: "São Paulo/SP",
  hours: "Segunda a sexta, das 09h às 18h",
  storeDiscount: 0,                    // desconto no preço normal em toda a loja (0.10 = 10%). 0 = desligado
  pixDiscount: 0.30,                   // DESCONTO NO PIX (0.30 = 30%)
  maxInstallments: 4,                  // parcelas sem juros
  minInstallment: 20,                  // parcela mínima em R$
  freeShippingFrom: 299,
  topbar: "Receba seu vape no mesmo dia em São Paulo e ABC • Aprovação até 15h30"
};

/* Ordem das categorias no menu (slugs do WooCommerce) */
const NAV = ["pod-descartavel", "pod-recarregavel", "e-liquidos", "vape", "vaporizador-de-ervas", "nicotina-oral", "acessorios"];

/* Filtros exibidos na listagem, na ordem */
const FILTERS = ["Tipo de Sabor", "Sabor", "Puffs", "Teor de nicotina", "Tipo de nicotina", "Quantidade em ml", "Resistência", "Ohm", "Cores"];

/* Produtos em DESTAQUE: aparecem na capa e em 1º lugar em todas as listas.
   Basta uma palavra do nome ou código (ex.: marca). Ordem = prioridade. */
const FEATURED = ["ignite"];

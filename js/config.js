/* =========================================================
   CONFIGURAÇÃO DA LOJA — edite aqui.
   O catálogo (produtos, preços, fotos) fica em js/catalog.js
   e é gerado automaticamente a partir do WooCommerce.
   ========================================================= */
const STORE = {
  name: "Vapor do Bom",
  whatsapp: "",                        // vazio = sem botões de WhatsApp (o atendimento é pelo chat do pedido)

  /* PEDIDOS: endereço do servidor no Google (Apps Script). Veja google/COMO-INSTALAR.md */
  api: "https://script.google.com/macros/s/AKfycbxvcr7gYAE9kFEVUJ2vniDrAdJwpzWzTjT_W-1fRoUgguwjFObFSrXu7fn58po1qTU/exec",
  /* PIX que recebe os pagamentos (aparece no QR Code do pedido) */
  pix: {
    chave: "+5566999527677",                         // CPF, CNPJ, e-mail, telefone (+55...) ou chave aleatória
    nome: "VAPOR DO BOM",              // nome do recebedor (até 25 letras, sem acento)
    cidade: "SAO PAULO"                // cidade do recebedor (até 15 letras, sem acento)
  },
  cartao: false,                       // false = não mostra parcelas no cartão (pagamento só no Pix)
  email: "contato@vapordobom.com.br",
  city: "Brasil",
  deliveryDays: 10,                    // prazo de entrega em dias úteis (todo o Brasil)
  hours: "Segunda a sexta, das 09h às 18h",
  storeDiscount: 0,                    // desconto no preço normal em toda a loja (0.10 = 10%). 0 = desligado
  allAvailable: true,                  // true = todos os sabores/opções disponíveis (ignora o estoque importado)
  pixDiscount: 0.30,                   // DESCONTO NO PIX (0.30 = 30%)
  maxInstallments: 4,                  // parcelas sem juros
  minInstallment: 20,                  // parcela mínima em R$
  freeShippingFrom: 150,               // frete grátis a partir deste valor (R$)
  topbar: "Entrega em até 10 dias úteis para todo o Brasil • Frete grátis acima de R$ 150"
};

/* Ordem das categorias no menu (slugs do WooCommerce) */
const NAV = ["pod-descartavel", "pod-recarregavel", "e-liquidos", "vape", "vaporizador-de-ervas", "nicotina-oral", "acessorios"];

/* Filtros exibidos na listagem, na ordem */
const FILTERS = ["Tipo de Sabor", "Sabor", "Puffs", "Teor de nicotina", "Tipo de nicotina", "Quantidade em ml", "Resistência", "Ohm", "Cores"];

/* Produtos em DESTAQUE: aparecem na capa e em 1º lugar em todas as listas.
   Basta uma palavra do nome ou código (ex.: marca). Ordem = prioridade. */
const FEATURED = ["ignite"];

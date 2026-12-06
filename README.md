# Vapor do Bom — Loja

Site estático (HTML + CSS + JS puro, sem build). Pronto para subir na Hostinger.

## Estrutura
- `index.html` — página única (rotas por `#/`: home, categoria, produto, busca, ofertas, checkout)
- `css/style.css` — identidade visual (paleta Vapor do Bom, Poppins)
- `js/config.js` — **configuração da loja** (WhatsApp, desconto Pix, parcelas, menu, filtros)
- `js/catalog.js` — catálogo completo (326 produtos, categorias, variações e preços), importado do WooCommerce
- `assets/produtos/` — fotos dos produtos (WebP otimizado)
- `js/app.js` — lógica (filtros, carrinho, checkout via WhatsApp)
- `assets/` — logo

## Catálogo
`js/catalog.js` foi gerado a partir da loja WooCommerce (preços, variações, estoque, fotos e descrições).
Cada produto tem `opts` (opções de compra), `vars` (variações com preço; `x:1` = esgotado), `facets` (filtros) e `img` (fotos).

## Rodar local
```bash
python3 -m http.server 5173
```

## Publicar na Hostinger
hPanel → Sites → Avançado → **Git** → conecte este repositório (branch `main`, diretório `public_html`).
Ou envie os arquivos pelo Gerenciador de Arquivos para `public_html`.

# Vapor do Bom — Loja

Site estático (HTML + CSS + JS puro, sem build). Pronto para subir na Hostinger.

## Estrutura
- `index.html` — página única (rotas por `#/`: home, categoria, produto, busca, ofertas, checkout)
- `css/style.css` — identidade visual (paleta Vapor do Bom, Poppins)
- `js/products.js` — **configuração da loja e catálogo** (WhatsApp, desconto Pix, parcelas, produtos)
- `js/app.js` — lógica (filtros, carrinho, checkout via WhatsApp)
- `assets/` — logo

## Editar produtos
Abra `js/products.js`. Cada produto tem nome, marca, puffs, preço, sabores etc.
Para usar foto real: coloque a imagem em `assets/produtos/` e adicione `image: "assets/produtos/arquivo.webp"`.

## Rodar local
```bash
python3 -m http.server 5173
```

## Publicar na Hostinger
hPanel → Sites → Avançado → **Git** → conecte este repositório (branch `main`, diretório `public_html`).
Ou envie os arquivos pelo Gerenciador de Arquivos para `public_html`.

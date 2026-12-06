/* Vapor do Bom — loja (front-end estático, sem build) */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const app = $("#app");
  const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const PER_PAGE = 12;

  const brl = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const pix = v => v * (1 - STORE.pixDiscount);
  const installments = v => Math.max(1, Math.min(STORE.maxInstallments, Math.floor(v / STORE.minInstallment)));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const waLink = (text = "") => `https://wa.me/${STORE.whatsapp}${text ? "?text=" + encodeURIComponent(text) : ""}`;

  /* ---------- Estoque: tudo disponível ---------- */
  if (STORE.allAvailable) PRODUCTS.forEach(p => { p.stock = 1; p.vars.forEach(v => delete v.x); });

  /* ---------- Desconto em toda a loja ---------- */
  const OFF = STORE.storeDiscount || 0;
  if (OFF > 0) {
    const cut = v => Math.round(v * (1 - OFF) * 100) / 100;
    PRODUCTS.forEach(p => {
      p.old = p.old || p.price;
      p.price = cut(p.price); p.max = cut(p.max);
      p.vars.forEach(v => { v.r = v.r || v.p; v.p = cut(v.p); });
    });
  }
  const offLabel = `${Math.round(OFF * 100)}% OFF`;
  const pixLabel = `${Math.round(STORE.pixDiscount * 100)}% OFF no Pix`;
  const PIXPROMO = STORE.pixDiscount >= 0.1;

  /* ---------- Categorias ---------- */
  const CATS = CATEGORIES_RAW;
  const catById = Object.fromEntries(CATS.map(c => [c.id, c]));
  const catBySlug = Object.fromEntries(CATS.map(c => [c.slug, c]));
  const rank = n => /^at[eé]/i.test(n) ? 0 : /^acima/i.test(n) ? 1e9 : (parseFloat(n.replace(/\./g, "")) || 5e8);
  const children = id => CATS.filter(c => c.parent === id).sort((a, b) => rank(a.name) - rank(b.name));
  const descendants = id => [id, ...children(id).flatMap(c => descendants(c.id))];
  const inCat = (p, id) => { const ids = descendants(id); return p.cats.some(c => ids.includes(c)); };
  const prettyCat = n => n.replace(/^POD\b/, "Pod");
  const mainCat = p => { for (const s of NAV) { const c = catBySlug[s]; if (c && inCat(p, c.id)) return c; } return catById[p.cats[0]]; };

  /* ---------- Imagem ---------- */
  const photo = (src, alt, eager) => src ? `<img src="${esc(src)}" alt="${esc(alt)}" ${eager ? "" : 'loading="lazy"'} decoding="async">` : `<span class="noimg">Sem foto</span>`;

  /* Ilustração de pod (só no destaque da home) */
  function podArt(a, b, label) {
    const id = "g" + Math.random().toString(36).slice(2, 7);
    return `<svg class="art pod" viewBox="0 0 100 220" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
      <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      <path d="M30 8h40a6 6 0 0 1 6 6l-3 30H27l-3-30a6 6 0 0 1 6-6Z" fill="#1a1024"/><rect x="22" y="42" width="56" height="20" rx="4" fill="#E5D5FA" opacity=".18"/>
      <rect x="16" y="58" width="68" height="156" rx="24" fill="url(#${id})"/><rect x="16" y="58" width="68" height="156" rx="24" fill="url(#${id}s)"/>
      <rect x="30" y="92" width="40" height="30" rx="6" fill="#11091C" opacity=".8"/><text x="50" y="112" text-anchor="middle" font-size="11" font-weight="700" fill="#00B9F5" font-family="Poppins">${label}</text>
      <rect x="46" y="150" width="8" height="34" rx="4" fill="#5ffbf1" opacity=".9"/></svg>`;
  }

  /* ---------- Carrinho ---------- */
  const cart = {
    items: (() => { try { return JSON.parse(ls.get("vdb_cart2") || "[]"); } catch { return []; } })(),
    save() { ls.set("vdb_cart2", JSON.stringify(this.items)); renderCart(); },
    add(item) {
      const it = this.items.find(i => i.id === item.id && i.variant === item.variant);
      it ? it.qty += item.qty : this.items.push(item);
      this.save(); bump();
    },
    set(idx, qty) { qty <= 0 ? this.items.splice(idx, 1) : this.items[idx].qty = qty; this.save(); },
    clear() { this.items = []; this.save(); },
    get subtotal() { return this.items.reduce((s, l) => s + l.price * l.qty, 0); },
    get count() { return this.items.reduce((s, i) => s + i.qty, 0); }
  };
  function bump() { const c = $("#cartCount"); c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); }

  function renderCart() {
    $("#cartCount").textContent = cart.count;
    $("#cartTotal").textContent = brl(cart.subtotal);
    if (!cart.items.length) {
      $("#cartItems").innerHTML = `<div class="cart-empty"><p>Seu carrinho está vazio.</p><br><a class="btn btn-ghost" href="#/categoria/pod-descartavel" data-close>Ver pods descartáveis</a></div>`;
      $("#cartFoot").innerHTML = ""; return;
    }
    $("#cartItems").innerHTML = cart.items.map((l, i) => `
      <div class="ci">
        <a class="ci-img ph" href="#/produto/${l.slug}" data-close>${photo(l.img, l.name)}</a>
        <div><b>${esc(l.name)}</b>${l.variant ? `<small>${esc(l.variant)}</small>` : ""}
          <div class="qty"><button data-q="${i}" data-d="-1" aria-label="Diminuir">−</button><span>${l.qty}</span><button data-q="${i}" data-d="1" aria-label="Aumentar">+</button></div></div>
        <div class="ci-right">${brl(l.price * l.qty)}<button data-rm="${i}">Remover</button></div>
      </div>`).join("");
    const sub = cart.subtotal, left = STORE.freeShippingFrom - sub;
    $("#cartFoot").innerHTML = `
      <div class="ship-bar">${left > 0 ? `Faltam <b>${brl(left)}</b> para frete grátis` : `<b>Frete grátis</b> liberado!`}<div><i style="width:${Math.min(100, sub / STORE.freeShippingFrom * 100)}%"></i></div></div>
      <div class="sum-row"><span>Subtotal</span><span>${brl(sub)}</span></div>
      <div class="sum-row total"><span>No Pix</span><span>${brl(pix(sub))}</span></div>
      <a class="btn btn-primary btn-block" href="#/checkout" data-close>Finalizar pedido</a>
      <button class="btn btn-ghost btn-block" data-close>Continuar comprando</button>`;
  }
  $("#cartItems").addEventListener("click", e => {
    const q = e.target.closest("[data-q]"), rm = e.target.closest("[data-rm]");
    if (q) cart.set(+q.dataset.q, cart.items[+q.dataset.q].qty + +q.dataset.d);
    if (rm) cart.set(+rm.dataset.rm, 0);
  });
  const openCart = () => { $("#cartDrawer").classList.add("on"); $("#overlay").classList.add("on"); };
  const closeAll = () => { $$(".drawer,.overlay,.nav,.filters").forEach(el => el.classList.remove("on")); };
  $("#cartBtn").onclick = openCart;
  $("#cartClose").onclick = closeAll;
  $("#overlay").onclick = closeAll;
  document.addEventListener("click", e => { if (e.target.closest("[data-close]")) closeAll(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeAll(); });

  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("on"), 2400); }

  /* ---------- Layout fixo ---------- */
  function shell() {
    $("#topbar").textContent = OFF > 0 ? `🔥 ${offLabel} em toda a loja • ${STORE.topbar}` : PIXPROMO ? `🔥 ${pixLabel} em todos os produtos • ${STORE.topbar}` : STORE.topbar;
    $("#navRow").innerHTML = NAV.map(s => catBySlug[s]).filter(Boolean).map(c => {
      const kids = children(c.id);
      return `<div class="nav-item"><a class="nav-link" href="#/categoria/${c.slug}">${esc(prettyCat(c.name))}${kids.length ? ' <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>' : ""}</a>
        ${kids.length ? `<div class="dropdown">${kids.map(k => `<a href="#/categoria/${k.slug}">${esc(k.name)}</a>`).join("")}<a href="#/categoria/${c.slug}"><b>Ver todos</b></a></div>` : ""}</div>`;
    }).join("") + `<div class="nav-item"><a class="nav-link hot" href="#/ofertas">Ofertas</a></div>`;
    const wa = waLink("Olá! Vim pelo site Vapor do Bom.");
    ["#waFloat", "#waHeader", "#footWa"].forEach(s => $(s).href = wa);
    $("#footWa").textContent = "WhatsApp: " + STORE.whatsapp.replace(/^55(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
    $("#footMail").textContent = STORE.email; $("#footMail").href = "mailto:" + STORE.email;
    $("#footHours").textContent = STORE.hours;
    $("#footCopy").textContent = `© ${new Date().getFullYear()} ${STORE.name}. Entregamos em todo o Brasil.`;
    $("#menuToggle").onclick = () => { $("#nav").classList.add("on"); $("#overlay").classList.add("on"); };
    $("#nav").addEventListener("click", e => { if (e.target.closest("a")) closeAll(); });
    $("#searchForm").onsubmit = e => { e.preventDefault(); location.hash = "#/busca?q=" + encodeURIComponent($("#searchInput").value.trim()); };
    if (!ls.get("vdb_age")) $("#ageGate").hidden = false;
    $("#ageYes").onclick = () => { ls.set("vdb_age", "1"); $("#ageGate").hidden = true; };
  }

  /* ---------- Card ---------- */
  function card(p, i = 0) {
    const off = p.old ? Math.round((1 - p.price / p.old) * 100) : 0;
    const n = installments(p.price), range = p.max > p.price + 0.001;
    const puffs = (p.facets.Puffs || [])[0];
    return `<article class="card" style="animation-delay:${Math.min(i, 8) * 40}ms">
      <a class="card-media ph" href="#/produto/${p.slug}" aria-label="${esc(p.name)}">${off ? `<span class="badge off">-${off}%</span>` : ""}${p.stock ? "" : `<span class="badge out">Esgotado</span>`}${isFeat(p) ? `<span class="badge">Destaque</span>` : ""}${photo(p.img[0], p.name)}</a>
      <div class="card-body">
        <span class="card-brand">${esc(prettyCat((mainCat(p) || {}).name || ""))}</span>
        <a class="card-title" href="#/produto/${p.slug}">${esc(p.name)}</a>
        ${puffs ? `<div class="card-meta"><span class="tag">${esc(puffs)}</span></div>` : ""}
        ${p.reviews ? `<div class="stars"><i>★</i>${p.rating.toFixed(1).replace(".", ",")} <span>(${p.reviews})</span></div>` : ""}
        <div class="price">${p.old ? `<s>${brl(p.old)}</s>` : ""}<strong>${range ? "<small>a partir de</small> " : ""}${brl(p.price)}</strong>
          <div class="pix">${brl(pix(p.price))} no Pix${PIXPROMO ? ` <span class="pix-off">-${Math.round(STORE.pixDiscount * 100)}%</span>` : ""}</div><div class="inst">ou ${n}x de ${brl(p.price / n)} sem juros</div></div>
        <a class="btn btn-primary" href="#/produto/${p.slug}">${p.opts.length ? "Ver opções" : "Comprar"}</a>
      </div></article>`;
  }

  /* ---------- Home ---------- */
  const ICON = {
    truck: '<svg viewBox="0 0 24 24"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
    pix: '<svg viewBox="0 0 24 24"><path d="m12 3 9 9-9 9-9-9z"/><path d="m8 12 4-4 4 4-4 4z"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 3 5 6v6c0 4 3 7.5 7 9 4-1.5 7-5 7-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
    chat: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-12 7l-5 1 1.4-4.2A8 8 0 1 1 21 12Z"/></svg>'
  };
  const featRank = p => { const h = norm(p.name + " " + p.sku); const i = FEATURED.findIndex(w => h.includes(norm(w))); return i < 0 ? 999 : i; };
  const isFeat = p => featRank(p) < 999;
  const popular = (a, b) => featRank(a) - featRank(b) || b.reviews - a.reviews || b.rating - a.rating || b.id - a.id;
  function home() {
    const pods = PRODUCTS.filter(p => p.stock && inCat(p, catBySlug["pod-descartavel"].id));
    const feat = PRODUCTS.filter(p => p.stock && isFeat(p)).sort(popular);
    const featName = FEATURED[0] ? FEATURED[0].replace(/^./, c => c.toUpperCase()) : "";
    const best = [...PRODUCTS].filter(p => p.stock).sort(popular).slice(0, 8);
    const news = [...pods].sort((a, b) => featRank(a) - featRank(b) || b.id - a.id).slice(0, 8);
    const offers = PRODUCTS.filter(p => p.old && p.stock).sort((a, b) => (b.old - b.price) / b.old - (a.old - a.price) / a.old).slice(0, 4);
    const navCats = NAV.map(s => catBySlug[s]).filter(Boolean);
    const catImg = c => (PRODUCTS.filter(p => p.stock && inCat(p, c.id)).sort(popular)[0] || {}).img?.[0];
    const puffKids = children(catBySlug["pod-descartavel"].id).filter(c => /puff/i.test(c.name));
    app.innerHTML = `
      <section class="hero container"><div class="hero-card">
        <div class="hero-copy">
          <span class="eyebrow">● ${feat.length ? `Destaque: ${esc(featName)}` : `Entrega para todo o Brasil`}</span>
          <h1>${OFF > 0 ? `${offLabel}<br>em <span>toda a loja.</span>` : PIXPROMO ? `${Math.round(STORE.pixDiscount * 100)}% OFF<br>pagando no <span>Pix.</span>` : `Mais sabor,<br>mais puffs, <span>do bom.</span>`}</h1>
          <p>${OFF > 0 ? `Todos os pods, juices e acessórios com ${offLabel}, e ainda mais ${Math.round(STORE.pixDiscount * 100)}% no Pix.` : PIXPROMO ? `${Math.round(STORE.pixDiscount * 100)}% de desconto em todos os produtos pagando no Pix. Entrega em até ${STORE.deliveryDays} dias úteis para todo o Brasil e frete grátis acima de ${brl(STORE.freeShippingFrom)}.` : "Pods descartáveis, recarregáveis, juices e acessórios das melhores marcas, com envio rápido e atendimento de verdade."}</p>
          <div class="hero-ctas">${feat.length ? `<a class="btn btn-primary" href="#/busca?q=${encodeURIComponent(FEATURED[0])}">Comprar ${esc(featName)}</a>` : `<a class="btn btn-primary" href="#/categoria/pod-descartavel">Comprar pods descartáveis</a>`}<a class="btn btn-ghost" href="#/ofertas">Ver ofertas</a></div>
          <div class="hero-stats"><div><b>${PRODUCTS.length}+</b>produtos</div><div><b>${OFF > 0 ? offLabel : STORE.maxInstallments + "x"}</b>${OFF > 0 ? "em tudo" : "sem juros"}</div><div><b>${Math.round(STORE.pixDiscount * 100)}% off</b>no Pix</div></div>
        </div>
        ${feat.length ? `<div class="hero-feat">${feat.slice(0, 4).map(p => `<a class="hf" href="#/produto/${p.slug}"><span class="hf-img ph">${photo(p.img[0], p.name, true)}<em>Destaque</em></span><b>${esc(p.name)}</b><span class="hf-price">${brl(p.price)} <small>${brl(pix(p.price))} no Pix</small></span></a>`).join("")}</div>`
          : `<div class="hero-art"><div class="pods">${podArt("#00B9F5", "#8618DC", "35K")}${podArt("#8618DC", "#D51AF0", "40K")}${podArt("#FFD600", "#FF7900", "20K")}</div></div>`}
      </div></section>

      <div class="container">
        <div class="perks">
          <div class="perk"><i>${ICON.truck}</i><div><b>Entrega para todo o Brasil</b><span>Em até ${STORE.deliveryDays} dias úteis, frete grátis acima de ${brl(STORE.freeShippingFrom)}</span></div></div>
          <div class="perk"><i>${ICON.pix}</i><div><b>${Math.round(STORE.pixDiscount * 100)}% off no Pix</b><span>ou ${STORE.maxInstallments}x sem juros no cartão</span></div></div>
          <div class="perk"><i>${ICON.shield}</i><div><b>Produtos originais</b><span>Garantia contra defeito de fábrica</span></div></div>
          <div class="perk"><i>${ICON.chat}</i><div><b>Atendimento humano</b><span>Tire dúvidas pelo WhatsApp</span></div></div>
        </div>

        <section class="section"><div class="section-head"><div><h2>Categorias</h2><p>Encontre o que combina com você</p></div></div>
          <div class="cats">${navCats.map(c => `<a class="cat" href="#/categoria/${c.slug}"><span class="cat-img ph">${photo(catImg(c), c.name)}</span><b>${esc(prettyCat(c.name))}</b><span>${c.count} produtos</span></a>`).join("")}</div>
        </section>

        ${puffKids.length ? `<section class="section"><div class="section-head"><div><h2>Pod descartável por puffs</h2><p>Escolha pela duração</p></div></div>
          <div class="puff-chips">${puffKids.map(c => `<a class="chip" href="#/categoria/${c.slug}">${esc(c.name)}</a>`).join("")}</div></section>` : ""}

        <section class="section"><div class="section-head"><div><h2>Mais vendidos</h2><p>Os favoritos da galera</p></div><a class="link-more" href="#/categoria/pod-descartavel">Ver todos →</a></div>
          <div class="grid">${best.map(card).join("")}</div>
        </section>

        <section class="section promo">
          <div class="promo-card promo-a"><h3>Frete grátis acima de ${brl(STORE.freeShippingFrom)}</h3><p>Entrega em até ${STORE.deliveryDays} dias úteis em qualquer lugar do Brasil.</p><a class="btn btn-warm" href="#/categoria/pod-descartavel">Montar meu combo</a></div>
          <div class="promo-card promo-b"><h3>Pods recarregáveis</h3><p>Aparelhos, refis e cartuchos com troca rápida.</p><a class="btn btn-ghost" style="border-color:#fff" href="#/categoria/pod-recarregavel">Conhecer</a></div>
        </section>

        ${offers.length ? `<section class="section"><div class="section-head"><div><h2>Ofertas</h2><p>Preços especiais por tempo limitado</p></div><a class="link-more" href="#/ofertas">Ver todas →</a></div>
          <div class="grid">${offers.map(card).join("")}</div></section>` : ""}

        <section class="section"><div class="section-head"><div><h2>Novidades em pod descartável</h2><p>Chegaram agora</p></div><a class="link-more" href="#/categoria/pod-descartavel">Ver todos →</a></div>
          <div class="grid">${news.map(card).join("")}</div>
        </section>
      </div>`;
  }

  /* ---------- Listagem (categoria / busca / ofertas) ---------- */
  const filterState = {};
  function listing({ key, title, sub, crumbs, base, subcats = [] }) {
    const st = filterState[key] ||= { f: {}, min: "", max: "", sort: "pop", page: 1 };
    const facetNames = FILTERS.filter(n => base.some(p => p.facets[n]));
    const counts = {};
    facetNames.forEach(n => { const o = {}; base.forEach(p => (p.facets[n] || []).forEach(v => o[v] = (o[v] || 0) + 1)); counts[n] = o; });
    const numSort = (a, b) => (parseFloat(a[0].replace(/\./g, "")) || 0) - (parseFloat(b[0].replace(/\./g, "")) || 0) || a[0].localeCompare(b[0]);

    function apply() {
      const list = base.filter(p =>
        Object.entries(st.f).every(([n, vals]) => !vals.length || (p.facets[n] || []).some(v => vals.includes(v))) &&
        (st.min === "" || p.price >= +st.min) && (st.max === "" || p.price <= +st.max));
      const sorters = { pop: popular, rating: (a, b) => b.rating - a.rating, new: (a, b) => b.id - a.id, asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price };
      return list.sort((a, b) => (b.stock - a.stock) || featRank(a) - featRank(b) || sorters[st.sort](a, b));
    }
    const group = n => {
      const entries = Object.entries(counts[n]); if (entries.length < 2 && !(st.f[n] || []).length) return "";
      /^(Puffs|Teor|Quantidade em|Ohm)/.test(n) ? entries.sort(numSort) : entries.sort((a, b) => b[1] - a[1]);
      return `<div class="fgroup"><h4>${esc(n)}</h4><div class="fopts">${entries.map(([v, c]) =>
        `<label class="fopt"><input type="checkbox" data-f="${esc(n)}" value="${esc(v)}" ${(st.f[n] || []).includes(v) ? "checked" : ""}>${esc(v)}<em>${c}</em></label>`).join("")}</div></div>`;
    };

    app.innerHTML = `<div class="container">
      <nav class="crumb">${crumbs}</nav>
      <h1 class="page-title">${esc(title)}</h1>${sub ? `<p class="page-sub">${esc(sub)}</p>` : ""}
      ${subcats.length ? `<div class="puff-chips subcats">${subcats.map(c => `<a class="chip" href="#/categoria/${c.slug}">${esc(c.name)} <em>${c.count}</em></a>`).join("")}</div>` : ""}
      <div class="shop">
        <aside class="filters" id="filters">
          <div class="filters-head"><h3>Filtros</h3><button class="icon-btn" data-close aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
          <div class="fgroup"><h4>Preço</h4><div class="price-range"><input type="number" inputmode="numeric" placeholder="Mín" id="pmin" value="${st.min}"><span>–</span><input type="number" inputmode="numeric" placeholder="Máx" id="pmax" value="${st.max}"></div></div>
          ${facetNames.map(group).join("")}
          <button class="btn btn-ghost btn-block" id="clearF" style="margin-top:8px">Limpar filtros</button>
        </aside>
        <div>
          <div class="toolbar">
            <button class="btn btn-ghost filter-btn" id="openF"><svg viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filtros</button>
            <span class="count" id="count"></span>
            <select class="select" id="sort" aria-label="Ordenar">
              <option value="pop">Mais populares</option><option value="rating">Melhor avaliados</option><option value="new">Mais recentes</option>
              <option value="asc">Menor preço</option><option value="desc">Maior preço</option>
            </select>
          </div>
          <div class="active-filters" id="chips"></div>
          <div class="grid" id="grid"></div>
          <div class="pager" id="pager"></div>
        </div>
      </div></div>`;

    $("#sort").value = st.sort;
    const draw = scroll => {
      const list = apply(), pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
      st.page = Math.min(st.page, pages);
      const start = (st.page - 1) * PER_PAGE, slice = list.slice(start, start + PER_PAGE);
      $("#count").textContent = list.length ? `Exibindo ${start + 1}–${start + slice.length} de ${list.length} resultados` : "Nenhum resultado";
      $("#grid").innerHTML = slice.length ? slice.map(card).join("") : `<div class="empty">Nenhum produto encontrado.<br><br><button class="btn btn-ghost" id="clear2">Limpar filtros</button></div>`;
      $("#pager").innerHTML = pages > 1 ? pagerHtml(st.page, pages) : "";
      const chips = Object.entries(st.f).flatMap(([n, vs]) => vs.map(v => [n, v]));
      $("#chips").innerHTML = chips.map(([n, v]) => `<button data-chip-n="${esc(n)}" data-chip-v="${esc(v)}">${esc(v)} ✕</button>`).join("");
      if (scroll) window.scrollTo({ top: $(".toolbar").getBoundingClientRect().top + scrollY - 160, behavior: "smooth" });
    };
    const clear = () => { Object.assign(st, { f: {}, min: "", max: "", page: 1 }); listing({ key, title, sub, crumbs, base, subcats }); };

    app.onchange = e => {
      const n = e.target.dataset.f;
      if (n) { const arr = st.f[n] ||= []; e.target.checked ? arr.push(e.target.value) : arr.splice(arr.indexOf(e.target.value), 1); st.page = 1; draw(); }
      if (e.target.id === "sort") { st.sort = e.target.value; draw(); }
    };
    app.oninput = e => { if (e.target.id === "pmin" || e.target.id === "pmax") { st[e.target.id === "pmin" ? "min" : "max"] = e.target.value; st.page = 1; draw(); } };
    app.onclick = e => {
      const pg = e.target.closest("[data-page]"); if (pg) { st.page = +pg.dataset.page; draw(true); }
      if (e.target.closest("#clearF,#clear2")) clear();
      if (e.target.closest("#openF")) { $("#filters").classList.add("on"); $("#overlay").classList.add("on"); }
      const ch = e.target.closest("[data-chip-n]");
      if (ch) { const n = ch.dataset.chipN, v = ch.dataset.chipV; st.f[n] = st.f[n].filter(x => x !== v); $$("[data-f]").forEach(i => i.checked = (st.f[i.dataset.f] || []).includes(i.value)); draw(); }
    };
    draw();
  }
  function pagerHtml(cur, pages) {
    const nums = [...new Set([1, cur - 1, cur, cur + 1, pages])].filter(n => n >= 1 && n <= pages).sort((a, b) => a - b);
    let out = cur > 1 ? `<button data-page="${cur - 1}" aria-label="Anterior">←</button>` : "", last = 0;
    nums.forEach(n => { if (n - last > 1) out += `<span class="gap">…</span>`; out += `<button class="${n === cur ? "on" : ""}" data-page="${n}">${n}</button>`; last = n; });
    return out + (cur < pages ? `<button data-page="${cur + 1}" aria-label="Próxima">→</button>` : "");
  }

  /* ---------- Produto ---------- */
  function product(slug) {
    const p = PRODUCTS.find(x => x.slug === slug);
    if (!p) return notFound();
    const sel = {}; let qty = 1, imgIdx = 0;
    const cat = mainCat(p);
    const related = PRODUCTS.filter(x => x.id !== p.id && x.stock && cat && inCat(x, cat.id)).sort(popular).slice(0, 4);
    const specs = ["Puffs", "Teor de nicotina", "Quantidade em ml", "Tipo de nicotina", "Resistência"].filter(n => p.facets[n]?.length === 1).slice(0, 3);
    const live = p.vars.filter(v => !v.x);
    const fits = (v, s) => Object.entries(s).every(([n, val]) => !v.a[n] || v.a[n] === val);
    const available = (n, val) => !p.vars.length || live.some(v => fits(v, { ...sel, [n]: val }));
    const current = () => p.opts.every(o => sel[o.n]) ? (p.vars.length ? live.find(v => fits(v, sel)) : { p: p.price }) : null;
    p.opts.forEach(o => { if (o.o.length === 1 && available(o.n, o.o[0])) sel[o.n] = o.o[0]; });

    document.title = `${p.name} — ${STORE.name}`;
    app.innerHTML = `<div class="container">
      <nav class="crumb"><a href="#/">Início</a>›${cat ? `<a href="#/categoria/${cat.slug}">${esc(prettyCat(cat.name))}</a>›` : ""}<span>${esc(p.name)}</span></nav>
      <div class="pdp">
        <div class="pdp-gallery">
          <div class="pdp-media ph" id="mainImg">${photo(p.img[0], p.name, true)}</div>
          ${p.img.length > 1 ? `<div class="thumbs">${p.img.map((s, i) => `<button class="thumb ph ${i ? "" : "on"}" data-img="${i}">${photo(s, p.name)}</button>`).join("")}</div>` : ""}
        </div>
        <div>
          ${p.sku ? `<span class="card-brand">Cód. ${esc(p.sku)}</span>` : ""}
          <h1>${esc(p.name)}</h1>
          ${p.reviews ? `<div class="stars"><i>★★★★★</i> ${p.rating.toFixed(1).replace(".", ",")} · ${p.reviews} avaliações</div>` : ""}
          <div class="price" id="priceBox"></div>
          ${specs.length ? `<div class="specs">${specs.map(n => `<div class="spec"><b>${esc(p.facets[n][0])}</b><span>${esc(n)}</span></div>`).join("")}</div>` : ""}
          <div id="opts"></div>
          <div class="buy-row">
            <div class="qty"><button id="qm" aria-label="Diminuir">−</button><span id="qv">1</span><button id="qp" aria-label="Aumentar">+</button></div>
            <button class="btn btn-primary" id="addCart">Adicionar ao carrinho</button>
          </div>
          <a class="btn btn-ghost btn-block" style="margin-top:10px" id="buyWa" target="_blank" rel="noopener">Comprar pelo WhatsApp</a>
          <p class="notice">⚠ Venda proibida para menores de 18 anos. Este produto contém nicotina, substância que causa dependência.</p>
        </div>
      </div>
      ${p.desc ? `<section class="pdp-desc"><h2>Descrição</h2>${p.desc}</section>` : ""}
      ${related.length ? `<section class="section"><div class="section-head"><h2>Você também pode gostar</h2></div><div class="grid">${related.map(card).join("")}</div></section>` : ""}
    </div>`;

    const variantText = () => p.opts.map(o => `${o.n}: ${sel[o.n]}`).join(" / ");
    function update() {
      $("#opts").innerHTML = p.opts.map(o => `<div class="opt-label">${esc(o.n)}: <span>${esc(sel[o.n] || "selecione")}</span></div>
        <div class="flavors">${o.o.map(v => { const ok = available(o.n, v); return `<button class="flavor ${sel[o.n] === v ? "on" : ""} ${ok ? "" : "off"}" data-n="${esc(o.n)}" data-v="${esc(v)}" ${ok ? "" : 'title="Esgotado"'}>${esc(v)}</button>`; }).join("")}</div>`).join("");
      const v = current(), price = v ? v.p : p.price, old = v ? v.r : p.old, n = installments(price);
      const range = !v && p.max > p.price + 0.001;
      $("#priceBox").innerHTML = `${old ? `<s>${brl(old)}</s>` : ""}<strong>${range ? "<small>a partir de</small> " : ""}${brl(price)}</strong>
        <div class="pix">${brl(pix(price))} à vista no Pix (${Math.round(STORE.pixDiscount * 100)}% off)</div><div class="inst">ou em até ${n}x de ${brl(price / n)} sem juros</div>`;
      const soldOut = !p.stock || (p.vars.length && !live.length);
      const ready = !!v && !soldOut;
      const btn = $("#addCart");
      btn.disabled = !ready;
      btn.textContent = soldOut ? "Esgotado" : ready ? "Adicionar ao carrinho" : "Selecione as opções";
      $("#buyWa").href = waLink(`Olá! Quero comprar: ${qty}x ${p.name}${p.opts.length ? ` (${variantText()})` : ""}`);
      if (v && v.i) setImg(v.i);
    }
    function setImg(src) { $("#mainImg").innerHTML = photo(src, p.name, true); }
    update();
    app.onclick = e => {
      const o = e.target.closest("[data-n]");
      if (o && !o.classList.contains("off")) { if (sel[o.dataset.n] === o.dataset.v) delete sel[o.dataset.n]; else sel[o.dataset.n] = o.dataset.v; update(); }
      const t = e.target.closest("[data-img]");
      if (t) { imgIdx = +t.dataset.img; setImg(p.img[imgIdx]); $$(".thumb").forEach((b, i) => b.classList.toggle("on", i === imgIdx)); }
      if (e.target.closest("#qm")) { qty = Math.max(1, qty - 1); $("#qv").textContent = qty; update(); }
      if (e.target.closest("#qp")) { qty++; $("#qv").textContent = qty; update(); }
      if (e.target.closest("#addCart")) {
        const v = current(); if (!v) return;
        cart.add({ id: p.id, slug: p.slug, name: p.name, img: v.i || p.img[0], variant: variantText(), price: v.p, qty });
        toast(`${p.name} adicionado!`); openCart();
      }
    };
  }

  /* ---------- Checkout (pedido enviado pelo WhatsApp) ---------- */
  function checkout() {
    const lines = cart.items;
    if (!lines.length) { app.innerHTML = `<div class="container static" style="text-align:center;padding-top:60px"><h1>Seu carrinho está vazio</h1><p>Adicione produtos para finalizar o pedido.</p><br><a class="btn btn-primary" href="#/categoria/pod-descartavel">Ver produtos</a></div>`; return; }
    const sub = cart.subtotal;
    app.innerHTML = `<div class="container">
      <nav class="crumb"><a href="#/">Início</a>›<span>Finalizar pedido</span></nav>
      <h1 class="page-title">Finalizar pedido</h1><p class="page-sub">Preencha seus dados e envie o pedido. Confirmamos disponibilidade, frete e pagamento pelo WhatsApp.</p>
      <form class="checkout" id="ckForm">
        <div class="panel"><h2>Seus dados</h2>
          <div class="form-grid">
            <label class="field full">Nome completo<input name="nome" required autocomplete="name"></label>
            <label class="field">WhatsApp<input name="tel" required inputmode="tel" autocomplete="tel" placeholder="(11) 90000-0000"></label>
            <label class="field">CEP<input name="cep" required inputmode="numeric" autocomplete="postal-code" placeholder="00000-000"></label>
            <label class="field full">Endereço<input name="end" required autocomplete="street-address" placeholder="Rua, número, complemento"></label>
            <label class="field">Bairro<input name="bairro" required></label>
            <label class="field">Cidade/UF<input name="cidade" required autocomplete="address-level2"></label>
          </div>
          <h2 style="margin-top:24px">Pagamento</h2>
          <div class="pay-opts">
            <label class="pay-opt"><input type="radio" name="pag" value="Pix" checked> Pix <small>${brl(pix(sub))}</small></label>
            <label class="pay-opt"><input type="radio" name="pag" value="Cartão de crédito"> Cartão de crédito <small style="color:var(--muted)">até ${installments(sub)}x sem juros</small></label>
          </div>
          <label class="fopt" style="margin-top:18px"><input type="checkbox" required> Declaro ter 18 anos ou mais.</label>
        </div>
        <div class="panel"><h2>Resumo</h2>
          ${lines.map(l => `<div class="sum-row" style="margin-bottom:10px;gap:12px"><span>${l.qty}x ${esc(l.name)}${l.variant ? `<br><small style="color:var(--muted)">${esc(l.variant)}</small>` : ""}</span><span style="white-space:nowrap">${brl(l.price * l.qty)}</span></div>`).join("")}
          <hr style="border:0;border-top:1px solid var(--line);margin:14px 0">
          <div class="sum-row"><span>Subtotal</span><span>${brl(sub)}</span></div>
          <div class="sum-row"><span>Frete</span><span>${sub >= STORE.freeShippingFrom ? "Grátis" : "A calcular"}</span></div>
          <div class="sum-row"><span>Prazo</span><span>até ${STORE.deliveryDays} dias úteis</span></div>
          <div class="sum-row total" style="margin:10px 0 18px"><span>Total no Pix</span><span>${brl(pix(sub))}</span></div>
          <button class="btn btn-primary btn-block">Enviar pedido pelo WhatsApp</button>
        </div>
      </form></div>`;
    $("#ckForm").onsubmit = e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target));
      const msg = [`*Novo pedido — ${STORE.name}*`, "", ...lines.map(l => `• ${l.qty}x ${l.name}${l.variant ? ` (${l.variant})` : ""} — ${brl(l.price * l.qty)}`), "",
        `Subtotal: ${brl(sub)}`, `Pagamento: ${d.pag}${d.pag === "Pix" ? ` (${brl(pix(sub))})` : ""}`, "",
        `Nome: ${d.nome}`, `WhatsApp: ${d.tel}`, `Endereço: ${d.end} — ${d.bairro}, ${d.cidade} — CEP ${d.cep}`].join("\n");
      const a = document.createElement("a"); a.href = waLink(msg); a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove();
      cart.clear(); toast("Pedido enviado! Continue no WhatsApp.");
      location.hash = "#/pagina/obrigado";
    };
  }

  /* ---------- Páginas institucionais ---------- */
  const PAGES = {
    sobre: ["Sobre nós", `A ${STORE.name} oferece pods, juices e acessórios selecionados, com atendimento próximo e entrega rápida para todo o Brasil.`],
    garantia: ["Garantia", "Todos os produtos têm garantia contra defeito de fábrica. Entre em contato pelo WhatsApp em até 7 dias após o recebimento."],
    privacidade: ["Política de privacidade", "Usamos seus dados apenas para processar e entregar seu pedido. Não compartilhamos informações com terceiros."],
    "como-comprar": ["Como comprar", "Escolha o produto e as opções, adicione ao carrinho e finalize. Seu pedido chega no nosso WhatsApp para confirmação de frete e pagamento."],
    envio: ["Formas de envio", `Entregamos em qualquer lugar do Brasil em até ${STORE.deliveryDays} dias úteis após a confirmação do pagamento. Frete grátis em compras acima de ${brl(STORE.freeShippingFrom)}.`],
    pagamento: ["Pagamento", `Pix com ${Math.round(STORE.pixDiscount * 100)}% de desconto ou cartão de crédito em até ${STORE.maxInstallments}x sem juros.`],
    trocas: ["Trocas e devoluções", "Por questões de higiene, produtos abertos não podem ser trocados, exceto em caso de defeito de fábrica."],
    obrigado: ["Pedido enviado! 💜", "Recebemos seu pedido pelo WhatsApp. Em instantes nossa equipe confirma o frete e o pagamento."]
  };
  function page(slug) {
    const pg = PAGES[slug]; if (!pg) return notFound();
    app.innerHTML = `<div class="container"><nav class="crumb"><a href="#/">Início</a>›<span>${pg[0]}</span></nav><div class="static"><h1>${pg[0]}</h1><p>${pg[1]}</p><br><a class="btn btn-primary" href="#/categoria/pod-descartavel">Ver produtos</a></div></div>`;
  }
  function notFound() { app.innerHTML = `<div class="container static" style="text-align:center;padding-top:60px"><h1>Página não encontrada</h1><br><a class="btn btn-primary" href="#/">Voltar ao início</a></div>`; }

  /* ---------- Router ---------- */
  function route() {
    const [path, qs] = (location.hash.slice(1) || "/").split("?");
    const q = new URLSearchParams(qs || "");
    const parts = path.split("/").filter(Boolean);
    app.onclick = app.onchange = app.oninput = null; closeAll();
    document.title = `${STORE.name} — Pods Descartáveis, Recarregáveis e Acessórios`;
    const top = parts[0] === "categoria" && catBySlug[parts[1]] ? (c => { while (c.parent && catById[c.parent]) c = catById[c.parent]; return c; })(catBySlug[parts[1]]) : null;
    $$(".nav-link").forEach(a => a.classList.toggle("active", !!top && a.getAttribute("href") === "#/categoria/" + top.slug));
    const home_ = `<a href="#/">Início</a>›`;

    if (!parts.length) home();
    else if (parts[0] === "categoria") {
      const c = catBySlug[parts[1]]; if (!c) return notFound();
      const chain = []; for (let x = c; x; x = catById[x.parent]) chain.unshift(x);
      document.title = `${prettyCat(c.name)} — ${STORE.name}`;
      listing({ key: "cat:" + c.slug, title: prettyCat(c.name), sub: "", base: PRODUCTS.filter(p => inCat(p, c.id)), subcats: children(c.id),
        crumbs: home_ + chain.map((x, i) => i === chain.length - 1 ? `<span>${esc(prettyCat(x.name))}</span>` : `<a href="#/categoria/${x.slug}">${esc(prettyCat(x.name))}</a>›`).join("") });
    }
    else if (parts[0] === "busca") {
      const term = (q.get("q") || "").trim(); $("#searchInput").value = term;
      const words = norm(term).split(/\s+/).filter(Boolean);
      const base = PRODUCTS.filter(p => { const hay = norm([p.name, p.sku, ...p.opts.flatMap(o => o.o), ...Object.values(p.facets).flat()].join(" ")); return words.every(w => hay.includes(w)); });
      listing({ key: "busca:" + words.join(" "), title: term ? `Resultados para “${term}”` : "Todos os produtos", sub: `${base.length} produto(s) encontrado(s)`, crumbs: `${home_}<span>Busca</span>`, base });
    }
    else if (parts[0] === "ofertas") listing({ key: "ofertas", title: "Ofertas", sub: "Preços especiais por tempo limitado.", crumbs: `${home_}<span>Ofertas</span>`, base: PRODUCTS.filter(p => p.old || (catBySlug.promocao && inCat(p, catBySlug.promocao.id))) });
    else if (parts[0] === "produto") product(parts[1]);
    else if (parts[0] === "checkout") checkout();
    else if (parts[0] === "pagina") page(parts[1]);
    else notFound();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  shell(); renderCart();
  window.addEventListener("hashchange", route);
  route();
})();

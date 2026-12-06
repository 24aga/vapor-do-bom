/* Vapor do Bom — loja (front-end estático, sem build) */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const app = $("#app");
  const PER_PAGE = 12;

  const brl = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const num = v => v.toLocaleString("pt-BR");
  const pix = v => v * (1 - STORE.pixDiscount);
  const installments = v => Math.max(1, Math.min(STORE.maxInstallments, Math.floor(v / STORE.minInstallment)));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const waLink = (text = "") => `https://wa.me/${STORE.whatsapp}${text ? "?text=" + encodeURIComponent(text) : ""}`;
  const catName = slug => (CATEGORIES.find(c => c.slug === slug) || {}).name || "Produtos";

  /* ---------- Ilustração do produto (SVG) ---------- */
  let gid = 0;
  function art(p, cls = "") {
    if (p.image) return `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">`;
    const [a, b] = p.colors; const id = "g" + (gid++);
    const defs = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
      <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;
    if (p.kind === "bottle") return `<svg class="art ${cls}" viewBox="0 0 100 200" role="img" aria-label="${esc(p.name)}">${defs}
      <rect x="40" y="6" width="20" height="34" rx="5" fill="#1a1024"/><rect x="30" y="38" width="40" height="18" rx="4" fill="#2a1b3d"/>
      <rect x="18" y="54" width="64" height="140" rx="14" fill="url(#${id})"/><rect x="18" y="54" width="64" height="140" rx="14" fill="url(#${id}s)"/>
      <rect x="26" y="100" width="48" height="56" rx="6" fill="#11091C" opacity=".55"/><text x="50" y="126" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="Poppins">SALT</text><text x="50" y="142" text-anchor="middle" font-size="9" fill="#E5D5FA" font-family="Poppins">${p.ml}ml</text></svg>`;
    if (p.kind === "case" || p.kind === "cable") return `<svg class="art ${cls}" viewBox="0 0 100 200" role="img" aria-label="${esc(p.name)}">${defs}
      ${p.kind === "case" ? `<rect x="14" y="20" width="72" height="170" rx="26" fill="none" stroke="url(#${id})" stroke-width="10"/><rect x="40" y="60" width="20" height="40" rx="8" fill="url(#${id})" opacity=".5"/>`
      : `<path d="M50 20 C 10 60, 90 100, 50 140 S 30 180, 50 190" fill="none" stroke="url(#${id})" stroke-width="8" stroke-linecap="round"/><rect x="40" y="6" width="20" height="26" rx="5" fill="#2a1b3d"/><rect x="40" y="176" width="20" height="20" rx="4" fill="#2a1b3d"/>`}</svg>`;
    return `<svg class="art ${cls}" viewBox="0 0 100 220" role="img" aria-label="${esc(p.name)}">${defs}
      <path d="M30 8h40a6 6 0 0 1 6 6l-3 30H27l-3-30a6 6 0 0 1 6-6Z" fill="#1a1024"/>
      <rect x="22" y="42" width="56" height="20" rx="4" fill="#E5D5FA" opacity=".18"/>
      <rect x="16" y="58" width="68" height="156" rx="24" fill="url(#${id})"/>
      <rect x="16" y="58" width="68" height="156" rx="24" fill="url(#${id}s)"/>
      ${p.screen ? `<rect x="30" y="92" width="40" height="30" rx="6" fill="#11091C" opacity=".8"/><text x="50" y="112" text-anchor="middle" font-size="11" font-weight="700" fill="#00B9F5" font-family="Poppins">${Math.round(p.puffs / 1000)}K</text>` : ""}
      <rect x="46" y="${p.screen ? 150 : 140}" width="8" height="34" rx="4" fill="#5ffbf1" opacity=".9"/>
    </svg>`;
  }

  /* ---------- Carrinho ---------- */
  const cart = {
    items: JSON.parse(localStorage.getItem("vdb_cart") || "[]"),
    save() { localStorage.setItem("vdb_cart", JSON.stringify(this.items)); renderCart(); },
    add(id, variant, qty = 1) {
      const it = this.items.find(i => i.id === id && i.variant === variant);
      it ? it.qty += qty : this.items.push({ id, variant, qty });
      this.save(); bump();
    },
    set(idx, qty) { qty <= 0 ? this.items.splice(idx, 1) : this.items[idx].qty = qty; this.save(); },
    clear() { this.items = []; this.save(); },
    get lines() { return this.items.map(i => ({ ...i, p: PRODUCTS.find(p => p.id === i.id) })).filter(l => l.p); },
    get subtotal() { return this.lines.reduce((s, l) => s + l.p.price * l.qty, 0); },
    get count() { return this.items.reduce((s, i) => s + i.qty, 0); }
  };
  function bump() { const c = $("#cartCount"); c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); }

  function renderCart() {
    $("#cartCount").textContent = cart.count;
    $("#cartTotal").textContent = brl(cart.subtotal);
    const lines = cart.lines;
    if (!lines.length) {
      $("#cartItems").innerHTML = `<div class="cart-empty"><p>Seu carrinho está vazio.</p><br><a class="btn btn-ghost" href="#/categoria/pod-descartavel" data-close>Ver pods descartáveis</a></div>`;
      $("#cartFoot").innerHTML = ""; return;
    }
    $("#cartItems").innerHTML = lines.map((l, i) => `
      <div class="ci">
        <a class="ci-img" href="#/produto/${l.p.slug}" data-close>${art(l.p)}</a>
        <div><b>${esc(l.p.name)}</b><small>${esc(l.p.variantLabel || "Sabor")}: ${esc(l.variant)}</small>
          <div class="qty"><button data-q="${i}" data-d="-1" aria-label="Diminuir">−</button><span>${l.qty}</span><button data-q="${i}" data-d="1" aria-label="Aumentar">+</button></div></div>
        <div class="ci-right">${brl(l.p.price * l.qty)}<button data-rm="${i}">Remover</button></div>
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

  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("on"), 2200); }

  /* ---------- Layout fixo ---------- */
  function shell() {
    $("#topbar").textContent = STORE.topbar;
    const podDrop = PUFF_RANGES.map(r => `<a href="#/categoria/pod-descartavel?puffs=${r.id}">${r.label} puffs</a>`).join("");
    const brands = [...new Set(PRODUCTS.map(p => p.brand))];
    $("#navRow").innerHTML = `
      <div class="nav-item"><a class="nav-link" href="#/categoria/pod-descartavel">Pod Descartável <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></a>
        <div class="dropdown"><small>Por puffs</small>${podDrop}<a href="#/categoria/pod-descartavel"><b>Ver todos</b></a></div></div>
      ${CATEGORIES.slice(1).map(c => `<div class="nav-item"><a class="nav-link" href="#/categoria/${c.slug}">${c.name}</a></div>`).join("")}
      <div class="nav-item"><a class="nav-link" href="#/busca?q=">Marcas <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></a>
        <div class="dropdown">${brands.map(b => `<a href="#/busca?q=${encodeURIComponent(b)}">${esc(b)}</a>`).join("")}</div></div>
      <div class="nav-item"><a class="nav-link hot" href="#/ofertas">Ofertas</a></div>`;
    const wa = waLink("Olá! Vim pelo site Vapor do Bom.");
    ["#waFloat", "#waHeader", "#footWa"].forEach(s => $(s).href = wa);
    $("#footWa").textContent = "WhatsApp: " + STORE.whatsapp.replace(/^55(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
    $("#footMail").textContent = STORE.email; $("#footMail").href = "mailto:" + STORE.email;
    $("#footHours").textContent = STORE.hours;
    $("#footCopy").textContent = `© ${new Date().getFullYear()} ${STORE.name} — ${STORE.city}. Atendimento para todo o Brasil.`;
    $("#menuToggle").onclick = () => { $("#nav").classList.add("on"); $("#overlay").classList.add("on"); };
    $("#nav").addEventListener("click", e => { if (e.target.closest("a")) closeAll(); });
    $("#searchForm").onsubmit = e => { e.preventDefault(); location.hash = "#/busca?q=" + encodeURIComponent($("#searchInput").value.trim()); };

    if (!localStorage.getItem("vdb_age")) $("#ageGate").hidden = false;
    $("#ageYes").onclick = () => { localStorage.setItem("vdb_age", "1"); $("#ageGate").hidden = true; };
  }

  /* ---------- Card ---------- */
  function card(p, i = 0) {
    const off = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
    const n = installments(p.price);
    const badge = p.badge ? `<span class="badge ${p.badge === "Lançamento" ? "new" : ""}">${esc(p.badge)}</span>` : "";
    return `<article class="card" style="animation-delay:${Math.min(i, 8) * 40}ms">
      <a class="card-media" href="#/produto/${p.slug}" aria-label="${esc(p.name)}">${badge}${off ? `<span class="badge off">-${off}%</span>` : ""}${art(p)}</a>
      <div class="card-body">
        <span class="card-brand">${esc(p.brand)}</span>
        <a class="card-title" href="#/produto/${p.slug}">${esc(p.name)}</a>
        <div class="card-meta">${p.puffs ? `<span class="tag">${num(p.puffs)} puffs</span>` : ""}${p.nicotine ? `<span class="tag">${p.nicotine}mg/ml</span>` : ""}<span class="tag">${p.flavors.length} ${p.variantLabel ? "opções" : "sabores"}</span></div>
        ${p.reviews ? `<div class="stars"><i>★</i>${p.rating.toFixed(1).replace(".", ",")} <span>(${p.reviews})</span></div>` : ""}
        <div class="price">${p.oldPrice ? `<s>${brl(p.oldPrice)}</s>` : ""}<strong>${brl(p.price)}</strong>
          <div class="pix">${brl(pix(p.price))} no Pix</div><div class="inst">ou ${n}x de ${brl(p.price / n)} sem juros</div></div>
        <a class="btn btn-primary" href="#/produto/${p.slug}">Ver opções</a>
      </div></article>`;
  }

  /* ---------- Home ---------- */
  const ICON = {
    truck: '<svg viewBox="0 0 24 24"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
    pix: '<svg viewBox="0 0 24 24"><path d="m12 3 9 9-9 9-9-9z"/><path d="m8 12 4-4 4 4-4 4z"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 3 5 6v6c0 4 3 7.5 7 9 4-1.5 7-5 7-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
    chat: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-12 7l-5 1 1.4-4.2A8 8 0 1 1 21 12Z"/></svg>'
  };
  function home() {
    const hero = [PRODUCTS[2], PRODUCTS[0], PRODUCTS[6]];
    const best = [...PRODUCTS].filter(p => p.category === "pod-descartavel").sort((a, b) => b.reviews - a.reviews).slice(0, 8);
    const news = PRODUCTS.filter(p => p.badge === "Lançamento" || p.badge === "Premium" || p.puffs >= 30000).slice(0, 4);
    const catArt = { "pod-descartavel": PRODUCTS[0], "pod-recarregavel": PRODUCTS.find(p => p.id === 30), refil: PRODUCTS.find(p => p.id === 40), juice: PRODUCTS.find(p => p.id === 50), acessorios: PRODUCTS.find(p => p.id === 61) };
    app.innerHTML = `
      <section class="hero container"><div class="hero-card">
        <div class="hero-copy">
          <span class="eyebrow">● Novidades da semana</span>
          <h1>Mais sabor,<br>mais puffs, <span>do bom.</span></h1>
          <p>Pods descartáveis e recarregáveis das melhores marcas, com envio rápido, preço justo e atendimento de verdade.</p>
          <div class="hero-ctas"><a class="btn btn-primary" href="#/categoria/pod-descartavel">Comprar pods descartáveis</a><a class="btn btn-ghost" href="#/ofertas">Ver ofertas</a></div>
          <div class="hero-stats"><div><b>+${PRODUCTS.reduce((s, p) => s + p.flavors.length, 0)}</b>sabores</div><div><b>até 50K</b>puffs</div><div><b>5% off</b>no Pix</div></div>
        </div>
        <div class="hero-art"><div class="pods">${hero.map(p => art(p, "pod")).join("")}</div></div>
      </div></section>

      <div class="container">
        <div class="perks">
          <div class="perk"><i>${ICON.truck}</i><div><b>Entrega no mesmo dia</b><span>São Paulo, pedidos até 15h30</span></div></div>
          <div class="perk"><i>${ICON.pix}</i><div><b>${STORE.pixDiscount * 100}% off no Pix</b><span>ou ${STORE.maxInstallments}x sem juros no cartão</span></div></div>
          <div class="perk"><i>${ICON.shield}</i><div><b>Produtos originais</b><span>Garantia contra defeito de fábrica</span></div></div>
          <div class="perk"><i>${ICON.chat}</i><div><b>Atendimento humano</b><span>Tire dúvidas pelo WhatsApp</span></div></div>
        </div>

        <section class="section"><div class="section-head"><div><h2>Categorias</h2><p>Encontre o que combina com você</p></div></div>
          <div class="cats">${CATEGORIES.map(c => `<a class="cat" href="#/categoria/${c.slug}">${art(catArt[c.slug], "cat-art")}<b>${c.name}</b><span>${c.desc}</span></a>`).join("")}</div>
        </section>

        <section class="section"><div class="section-head"><div><h2>Pod descartável por puffs</h2><p>Escolha pela duração</p></div></div>
          <div class="puff-chips">${PUFF_RANGES.map(r => `<a class="chip" href="#/categoria/pod-descartavel?puffs=${r.id}">${r.label} puffs</a>`).join("")}</div>
        </section>

        <section class="section"><div class="section-head"><div><h2>Mais vendidos</h2><p>Os favoritos da galera</p></div><a class="link-more" href="#/categoria/pod-descartavel">Ver todos →</a></div>
          <div class="grid">${best.map(card).join("")}</div>
        </section>

        <section class="section promo">
          <div class="promo-card promo-a"><h3>Leve 3 pods e ganhe frete grátis</h3><p>Em compras acima de ${brl(STORE.freeShippingFrom)} para todo o Brasil.</p><a class="btn btn-warm" href="#/categoria/pod-descartavel">Montar meu combo</a>${art(PRODUCTS[4], "deco")}</div>
          <div class="promo-card promo-b"><h3>Lançamentos 30K+ puffs</h3><p>Telas digitais, dual mesh e muito mais sabor.</p><a class="btn btn-ghost" style="border-color:#fff" href="#/categoria/pod-descartavel?puffs=30a40">Conhecer</a>${art(PRODUCTS[8], "deco")}</div>
        </section>

        <section class="section"><div class="section-head"><div><h2>Lançamentos e alta performance</h2><p>Mais puffs, mais tecnologia</p></div></div>
          <div class="grid">${news.map(card).join("")}</div>
        </section>
      </div>`;
  }

  /* ---------- Listagem (categoria / busca / ofertas) ---------- */
  const filterState = {};
  function listing({ key, title, sub, crumbs, base, preset = {} }) {
    const st = filterState[key] ||= { brand: [], tipo: [], puffs: [], nic: [], min: "", max: "", sort: "pop", page: 1 };
    if (preset.puffs) { st.puffs = [preset.puffs]; st.page = 1; }

    const facets = list => ({
      brand: count(list, p => [p.brand]),
      tipo: count(list, p => p.tipoSabor),
      puffs: Object.fromEntries(PUFF_RANGES.map(r => [r.id, list.filter(p => p.puffs && p.puffs >= r.min && p.puffs <= r.max).length])),
      nic: count(list.filter(p => p.nicotine), p => [p.nicotine + "mg/ml"])
    });
    function count(list, fn) { const o = {}; list.forEach(p => fn(p).forEach(v => o[v] = (o[v] || 0) + 1)); return o; }
    const F = facets(base);

    function apply() {
      let list = base.filter(p =>
        (!st.brand.length || st.brand.includes(p.brand)) &&
        (!st.tipo.length || p.tipoSabor.some(t => st.tipo.includes(t))) &&
        (!st.puffs.length || st.puffs.some(id => { const r = PUFF_RANGES.find(x => x.id === id); return p.puffs >= r.min && p.puffs <= r.max && p.puffs; })) &&
        (!st.nic.length || st.nic.includes(p.nicotine + "mg/ml")) &&
        (st.min === "" || p.price >= +st.min) && (st.max === "" || p.price <= +st.max));
      const sorters = { pop: (a, b) => b.reviews - a.reviews, rating: (a, b) => b.rating - a.rating, new: (a, b) => b.id - a.id, asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price, puffs: (a, b) => b.puffs - a.puffs };
      return list.sort(sorters[st.sort]);
    }

    const group = (name, keyName, entries, labelFn = x => x) => entries.length ? `<div class="fgroup"><h4>${name}</h4>${entries.map(([v, c]) =>
      `<label class="fopt"><input type="checkbox" data-f="${keyName}" value="${esc(v)}" ${st[keyName].includes(v) ? "checked" : ""}>${esc(labelFn(v))}<em>${c}</em></label>`).join("")}</div>` : "";

    app.innerHTML = `<div class="container">
      <nav class="crumb">${crumbs}</nav>
      <h1 class="page-title">${esc(title)}</h1><p class="page-sub">${esc(sub)}</p>
      <div class="shop">
        <aside class="filters" id="filters">
          <div class="filters-head"><h3>Filtros</h3><button class="icon-btn" data-close aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
          <div class="fgroup"><h4>Preço</h4><div class="price-range"><input type="number" inputmode="numeric" placeholder="Mín" id="pmin" value="${st.min}"><span>–</span><input type="number" inputmode="numeric" placeholder="Máx" id="pmax" value="${st.max}"></div></div>
          ${group("Puffs", "puffs", Object.entries(F.puffs).filter(([, c]) => c), id => PUFF_RANGES.find(r => r.id === id).label)}
          ${group("Tipo de sabor", "tipo", Object.entries(F.tipo).sort((a, b) => b[1] - a[1]))}
          ${group("Marca", "brand", Object.entries(F.brand).sort())}
          ${group("Teor de nicotina", "nic", Object.entries(F.nic).sort())}
          <button class="btn btn-ghost btn-block" id="clearF" style="margin-top:8px">Limpar filtros</button>
        </aside>
        <div>
          <div class="toolbar">
            <button class="btn btn-ghost filter-btn" id="openF"><svg viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filtros</button>
            <span class="count" id="count"></span>
            <select class="select" id="sort" aria-label="Ordenar">
              <option value="pop">Mais populares</option><option value="rating">Melhor avaliados</option><option value="new">Mais recentes</option>
              <option value="asc">Menor preço</option><option value="desc">Maior preço</option><option value="puffs">Mais puffs</option>
            </select>
          </div>
          <div class="active-filters" id="chips"></div>
          <div class="grid" id="grid"></div>
          <div class="pager" id="pager"></div>
          ${key === "cat:pod-descartavel" ? seoPod() : ""}
        </div>
      </div></div>`;

    $("#sort").value = st.sort;
    const draw = (scroll) => {
      const list = apply(), pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
      st.page = Math.min(st.page, pages);
      const start = (st.page - 1) * PER_PAGE, slice = list.slice(start, start + PER_PAGE);
      $("#count").textContent = list.length ? `Exibindo ${start + 1}–${start + slice.length} de ${list.length} resultados` : "Nenhum resultado";
      $("#grid").innerHTML = slice.length ? slice.map(card).join("") : `<div class="empty">Nenhum produto encontrado com esses filtros.<br><br><button class="btn btn-ghost" id="clear2">Limpar filtros</button></div>`;
      $("#pager").innerHTML = pages > 1 ? Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === st.page ? "on" : ""}" data-page="${i + 1}">${i + 1}</button>`).join("") : "";
      const chips = [...st.brand, ...st.tipo, ...st.nic, ...st.puffs.map(id => PUFF_RANGES.find(r => r.id === id).label + " puffs")];
      $("#chips").innerHTML = chips.map(c => `<button data-chip="${esc(c)}">${esc(c)} ✕</button>`).join("");
      if (scroll) window.scrollTo({ top: $(".toolbar").getBoundingClientRect().top + scrollY - 160, behavior: "smooth" });
    };
    const clear = () => { Object.assign(st, { brand: [], tipo: [], puffs: [], nic: [], min: "", max: "", page: 1 }); listing({ key, title, sub, crumbs, base }); };

    app.onchange = e => {
      const f = e.target.dataset.f;
      if (f) { const arr = st[f]; e.target.checked ? arr.push(e.target.value) : arr.splice(arr.indexOf(e.target.value), 1); st.page = 1; draw(); }
      if (e.target.id === "sort") { st.sort = e.target.value; draw(); }
    };
    app.oninput = e => { if (e.target.id === "pmin" || e.target.id === "pmax") { st[e.target.id === "pmin" ? "min" : "max"] = e.target.value; st.page = 1; draw(); } };
    app.onclick = e => {
      const pg = e.target.closest("[data-page]"); if (pg) { st.page = +pg.dataset.page; draw(true); }
      if (e.target.closest("#clearF,#clear2")) clear();
      if (e.target.closest("#openF")) { $("#filters").classList.add("on"); $("#overlay").classList.add("on"); }
      const ch = e.target.closest("[data-chip]");
      if (ch) { const v = ch.dataset.chip; ["brand", "tipo", "nic"].forEach(k => st[k] = st[k].filter(x => x !== v)); st.puffs = st.puffs.filter(id => PUFF_RANGES.find(r => r.id === id).label + " puffs" !== v); $$(`[data-f]`).forEach(i => i.checked = st[i.dataset.f].includes(i.value)); draw(); }
    };
    draw();
  }

  function seoPod() {
    return `<section class="seo"><h2>Pod descartável: prático, sem manutenção</h2>
      <p>O pod descartável já vem carregado e com líquido, pronto para usar. Sem recarga de juice, sem troca de resistência.</p>
      <h3>Como escolher</h3><ul>
      <li><b>Puffs:</b> indicam a duração aproximada — de 800 a mais de 40.000.</li>
      <li><b>Sabor:</b> frutados, ice, mentolados, doces, bebidas e tabaco.</li>
      <li><b>Nicotina:</b> verifique o teor (mg/ml) na ficha de cada produto.</li></ul>
      <h3>Atenção</h3><p>Produtos destinados exclusivamente a maiores de 18 anos. Contêm nicotina, substância que causa dependência.</p></section>`;
  }

  /* ---------- Produto ---------- */
  function product(slug) {
    const p = PRODUCTS.find(x => x.slug === slug);
    if (!p) return notFound();
    let variant = p.flavors[0], qty = 1;
    const n = installments(p.price);
    const related = PRODUCTS.filter(x => x.id !== p.id && x.category === p.category).sort((a, b) => Math.abs(a.puffs - p.puffs) - Math.abs(b.puffs - p.puffs)).slice(0, 4);
    const specs = [p.puffs && [num(p.puffs), "puffs"], p.ml && [p.ml + "ml", "líquido"], p.nicotine && [p.nicotine + "mg/ml", "nicotina"], ["Recarregável", "bateria USB-C"]].filter(Boolean).slice(0, 3);
    document.title = `${p.name} — ${STORE.name}`;
    app.innerHTML = `<div class="container">
      <nav class="crumb"><a href="#/">Início</a>›<a href="#/categoria/${p.category}">${catName(p.category)}</a>›<span>${esc(p.name)}</span></nav>
      <div class="pdp">
        <div class="pdp-media">${art(p)}</div>
        <div>
          <span class="card-brand">${esc(p.brand)}</span>
          <h1>${esc(p.name)}</h1>
          ${p.reviews ? `<div class="stars"><i>★★★★★</i> ${p.rating.toFixed(1).replace(".", ",")} · ${p.reviews} avaliações</div>` : ""}
          <div class="price">${p.oldPrice ? `<s>${brl(p.oldPrice)}</s>` : ""}<strong>${brl(p.price)}</strong>
            <div class="pix">${brl(pix(p.price))} à vista no Pix (${STORE.pixDiscount * 100}% off)</div><div class="inst">ou em até ${n}x de ${brl(p.price / n)} sem juros</div></div>
          <div class="specs">${specs.map(([b, s]) => `<div class="spec"><b>${b}</b><span>${s}</span></div>`).join("")}</div>
          <div class="opt-label">${esc(p.variantLabel || "Sabor")}: <span id="vName">${esc(variant)}</span></div>
          <div class="flavors">${p.flavors.map((f, i) => `<button class="flavor ${i ? "" : "on"}" data-v="${esc(f)}">${esc(f)}</button>`).join("")}</div>
          <div class="buy-row">
            <div class="qty"><button id="qm" aria-label="Diminuir">−</button><span id="qv">1</span><button id="qp" aria-label="Aumentar">+</button></div>
            <button class="btn btn-primary" id="addCart">Adicionar ao carrinho</button>
          </div>
          <a class="btn btn-ghost btn-block" style="margin-top:10px" id="buyWa" target="_blank" rel="noopener">Comprar pelo WhatsApp</a>
          <p class="notice">⚠ Venda proibida para menores de 18 anos. Este produto contém nicotina, substância que causa dependência.</p>
          <div class="pdp-desc"><h3>Sobre o produto</h3>
            <p>${esc(p.name)} da ${esc(p.brand)}${p.puffs ? `, com até ${num(p.puffs)} puffs` : ""}${p.ml ? ` e ${p.ml}ml` : ""}. ${catName(p.category)} com acabamento premium e ótima produção de vapor.</p>
            <ul><li>Disponível em ${p.flavors.length} ${p.variantLabel ? "opções" : "sabores"}</li>${p.screen ? "<li>Display digital de bateria e líquido</li>" : ""}<li>Garantia contra defeito de fábrica</li></ul></div>
        </div>
      </div>
      ${related.length ? `<section class="section"><div class="section-head"><h2>Você também pode gostar</h2></div><div class="grid">${related.map(card).join("")}</div></section>` : ""}
    </div>`;
    const waBuy = () => $("#buyWa").href = waLink(`Olá! Quero comprar: ${qty}x ${p.name} — ${p.variantLabel || "Sabor"}: ${variant}`);
    waBuy();
    app.onclick = e => {
      const v = e.target.closest("[data-v]");
      if (v) { variant = v.dataset.v; $$(".flavor").forEach(b => b.classList.toggle("on", b === v)); $("#vName").textContent = variant; waBuy(); }
      if (e.target.closest("#qm")) { qty = Math.max(1, qty - 1); $("#qv").textContent = qty; waBuy(); }
      if (e.target.closest("#qp")) { qty++; $("#qv").textContent = qty; waBuy(); }
      if (e.target.closest("#addCart")) { cart.add(p.id, variant, qty); toast(`${p.name} (${variant}) adicionado!`); openCart(); }
    };
  }

  /* ---------- Checkout (pedido enviado pelo WhatsApp) ---------- */
  function checkout() {
    const lines = cart.lines;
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
          ${lines.map(l => `<div class="sum-row" style="margin-bottom:10px"><span>${l.qty}x ${esc(l.p.name)}<br><small style="color:var(--muted)">${esc(l.variant)}</small></span><span>${brl(l.p.price * l.qty)}</span></div>`).join("")}
          <hr style="border:0;border-top:1px solid var(--line);margin:14px 0">
          <div class="sum-row"><span>Subtotal</span><span>${brl(sub)}</span></div>
          <div class="sum-row"><span>Frete</span><span>${sub >= STORE.freeShippingFrom ? "Grátis" : "A calcular"}</span></div>
          <div class="sum-row total" style="margin:10px 0 18px"><span>Total no Pix</span><span>${brl(pix(sub))}</span></div>
          <button class="btn btn-primary btn-block">Enviar pedido pelo WhatsApp</button>
        </div>
      </form></div>`;
    $("#ckForm").onsubmit = e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target));
      const msg = [`*Novo pedido — ${STORE.name}*`, "", ...lines.map(l => `• ${l.qty}x ${l.p.name} (${l.variant}) — ${brl(l.p.price * l.qty)}`), "",
        `Subtotal: ${brl(sub)}`, `Pagamento: ${d.pag}${d.pag === "Pix" ? ` (${brl(pix(sub))})` : ""}`, "",
        `Nome: ${d.nome}`, `WhatsApp: ${d.tel}`, `Endereço: ${d.end} — ${d.bairro}, ${d.cidade} — CEP ${d.cep}`].join("\n");
      window.open(waLink(msg), "_blank");
      cart.clear(); toast("Pedido enviado! Continue no WhatsApp.");
      location.hash = "#/pagina/obrigado";
    };
  }

  /* ---------- Páginas institucionais ---------- */
  const PAGES = {
    sobre: ["Sobre nós", `A ${STORE.name} nasceu para oferecer pods e acessórios selecionados com atendimento próximo e entrega rápida.`],
    garantia: ["Garantia", "Todos os produtos têm garantia contra defeito de fábrica. Entre em contato pelo WhatsApp em até 7 dias após o recebimento."],
    privacidade: ["Política de privacidade", "Usamos seus dados apenas para processar e entregar seu pedido. Não compartilhamos informações com terceiros."],
    "como-comprar": ["Como comprar", "Escolha o produto e o sabor, adicione ao carrinho e finalize. Seu pedido chega no nosso WhatsApp para confirmação de frete e pagamento."],
    envio: ["Formas de envio", "Entrega no mesmo dia em São Paulo para pedidos aprovados até 15h30. Demais regiões via transportadora."],
    pagamento: ["Pagamento", `Pix com ${STORE.pixDiscount * 100}% de desconto ou cartão de crédito em até ${STORE.maxInstallments}x sem juros.`],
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
    $$(".nav-link").forEach(a => a.classList.toggle("active", path !== "/" && a.getAttribute("href").split("?")[0] === "#" + path));
    const home_ = `<a href="#/">Início</a>›`;

    if (!parts.length) home();
    else if (parts[0] === "categoria") {
      const c = CATEGORIES.find(x => x.slug === parts[1]); if (!c) return notFound();
      document.title = `${c.name} — ${STORE.name}`;
      listing({ key: "cat:" + c.slug, title: c.name, sub: c.desc, crumbs: `${home_}<span>${c.name}</span>`, base: PRODUCTS.filter(p => p.category === c.slug), preset: { puffs: q.get("puffs") } });
    }
    else if (parts[0] === "busca") {
      const term = (q.get("q") || "").trim(); $("#searchInput").value = term;
      const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      const t = norm(term);
      const base = PRODUCTS.filter(p => !t || norm([p.name, p.brand, catName(p.category), ...p.flavors, ...p.tipoSabor].join(" ")).includes(t));
      listing({ key: "busca:" + t, title: term ? `Resultados para “${term}”` : "Todos os produtos", sub: `${base.length} produto(s) encontrado(s)`, crumbs: `${home_}<span>Busca</span>`, base });
    }
    else if (parts[0] === "ofertas") listing({ key: "ofertas", title: "Ofertas", sub: "Preços especiais por tempo limitado.", crumbs: `${home_}<span>Ofertas</span>`, base: PRODUCTS.filter(p => p.oldPrice) });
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

(function () {
  const C = window.CAFE_CONFIG, P = window.CAFE_CATALOG, O = window.CAFE_OPTIONS;
  const $ = (id) => document.getElementById(id);
  const fmt = (v) => 'R$ ' + v.toFixed(2).replace('.', ',');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  let cart = load('cd_cart', []), coupon = null, useCb = false, busy = false, cat = 'all', draft = null, done = null, pay = '';
  const cust = { name: '', phone: '', address: '' };
  const save = () => localStorage.setItem('cd_cart', JSON.stringify(cart));
  const pk = (c) => (c.temp === 'hot' ? `Copo ${O.cups[c.cup || 'kraft'].toLowerCase()} com tampa ${O.lids[c.lid || 'black'].toLowerCase()} com bico` : O.pack.iced);
  const prod = (id) => P.find((p) => p.id === id);
  const unit = (p, o) => p.price + O.sizes[o.size].extra + (p.milk && o.milk ? O.milk[o.milk][1] : 0);

  function toast(msg, bad) {
    const el = document.createElement('div');
    el.className = 'cd-toast' + (bad ? ' bad' : '');
    el.textContent = msg; $('toasts').appendChild(el);
    setTimeout(() => el.remove(), 2800);
  }
  window.CD = { toast, fmt, esc };
  function waLink(text) {
    const n = (C.whatsappNumber || '').replace(/\D/g, '');
    return n ? `https://wa.me/${n}?text=${encodeURIComponent(text || 'Olá! Gostaria de atendimento.')}` : null;
  }
  function openWa(text) {
    const l = waLink(text);
    l ? window.open(l, '_blank', 'noopener') : toast('WhatsApp ainda não configurado (config.js).', true);
  }

  // ---------- Catálogo ----------
  function renderCatalog() {
    const used = Object.keys(O.cats).filter((k) => P.some((p) => p.cats.includes(k)));
    $('categoryTabs').innerHTML = [['all', 'Todos'], ...used.map((k) => [k, O.cats[k]])]
      .map(([k, l]) => `<button class="cd-tab ${cat === k ? 'on' : ''}" data-cat="${k}">${l}</button>`).join('');
    $('productGrid').innerHTML = P.filter((p) => cat === 'all' || p.cats.includes(cat)).map((p) => {
      const t = p.sizes.hot ? 'hot' : 'iced', sz = p.sizes[t][0];
      const all = [...(p.sizes.hot || []), ...(p.sizes.iced || [])];
      const vol = [...new Set(all)].map((s) => O.sizes[s].ml).join(' · ');
      const temps = Object.keys(p.sizes).map((k) => O.temps[k]).join(' / ');
      return `<article class="coffee-card rounded-2xl shadow-lg p-6 flex flex-col">
        <div class="cd-cup">${window.cupSVG(t, sz, p.color, { cup: 'kraft', lid: 'black' })}</div>
        <h3 class="text-xl font-semibold mb-1 cd-title" data-detail="${p.id}" tabindex="0">${p.name}</h3>
        <p class="cd-meta">${temps} · ${vol}</p>
        <p class="text-gray-600 mb-3">${p.desc}</p>
        <p class="cd-ing"><b>Ingredientes:</b> ${p.ingredients}</p>
        <div class="cd-chips">${p.traits.map((x) => `<span>${x}</span>`).join('')}</div>
        <p class="cd-meta" data-rate="${p.id}">☆ Ainda sem avaliações</p>
        <div class="flex items-center justify-between mt-auto pt-3">
          <span class="text-2xl font-bold text-amber-600"><small class="cd-from">a partir de</small> ${fmt(p.price)}</span>
          <button class="add-to-cart px-4 py-2 rounded-lg transition-colors" data-open="${p.id}">Personalizar</button>
        </div></article>`;
    }).join('');
    document.dispatchEvent(new Event('cd:catalog'));
  }

  // ---------- Personalização ----------
  function openCustom(pid, uid) {
    const p = prod(pid), it = cart.find((c) => c.uid === uid);
    const t = it ? it.temp : (p.sizes.hot ? 'hot' : 'iced');
    draft = it ? { ...it } : { uid: null, pid, temp: t, size: p.sizes[t][0], cup: 'kraft', lid: 'black', sugar: 'white', milk: p.milk ? 'integral' : null, qty: 1 };
    renderCustom(); $('customModal').classList.remove('hidden');
  }
  function renderCustom() {
    const p = prod(draft.pid), d = draft, u = unit(p, d);
    const radio = (name, val, label, extra, on) => `<button class="cd-opt ${on ? 'on' : ''}" data-set="${name}" data-val="${val}">${label}${extra ? `<small>${extra}</small>` : ''}</button>`;
    $('customBody').innerHTML = `
      <div class="cd-pv"><div class="cd-cup sm">${window.cupSVG(d.temp, d.size, p.color, d)}</div>
        <div><h3>${p.name}</h3><p class="cd-meta">${pk(d)}</p><p class="cd-meta">${O.sizes[d.size].ml}</p></div></div>
      ${Object.keys(p.sizes).length > 1 ? `<h4>Temperatura e embalagem</h4><div class="cd-row">${Object.keys(p.sizes).map((k) => radio('temp', k, O.temps[k], '', d.temp === k)).join('')}</div>` : ''}
      ${d.temp === 'hot' ? `<h4>Copo</h4><div class="cd-row">${Object.entries(O.cups).map(([k, l]) => radio('cup', k, l, '', d.cup === k)).join('')}</div><h4>Tampa</h4><div class="cd-row">${Object.entries(O.lids).map(([k, l]) => radio('lid', k, l, '', d.lid === k)).join('')}</div>` : ''}
      <h4>Tamanho</h4><div class="cd-row">${p.sizes[d.temp].map((s) => radio('size', s, O.sizes[s].label, `${O.sizes[s].ml}${O.sizes[s].extra ? ' · +' + fmt(O.sizes[s].extra) : ''}`, d.size === s)).join('')}</div>
      <h4>Açúcar e adoçantes</h4><div class="cd-row">${Object.entries(O.sugar).map(([k, l]) => radio('sugar', k, l, '', d.sugar === k)).join('')}</div>
      ${p.milk ? `<h4>Tipo de leite</h4><div class="cd-row">${Object.entries(O.milk).map(([k, [l, x]]) => radio('milk', k, l, x ? '+' + fmt(x) : '', d.milk === k)).join('')}</div>` : ''}
      <div class="cd-foot"><div class="cd-qty"><button data-q="-1" aria-label="Menos">−</button><b>${d.qty}</b><button data-q="1" aria-label="Mais">+</button></div>
        <button class="cd-cta" data-confirm="1">${d.uid ? 'Salvar alterações' : 'Adicionar'} · ${fmt(u * d.qty)}</button></div>`;
  }
  function confirmCustom() {
    const d = draft, p = prod(d.pid);
    if (!p.sizes[d.temp] || !p.sizes[d.temp].includes(d.size)) return toast('Combinação de tamanho/temperatura inválida.', true);
    if (d.uid) { cart = cart.map((c) => (c.uid === d.uid ? { ...d } : c)); toast('Pedido atualizado.'); }
    else {
      const same = cart.find((c) => ['pid', 'temp', 'size', 'cup', 'lid', 'sugar', 'milk'].every((k) => c[k] === d[k]));
      same ? (same.qty += d.qty) : cart.push({ ...d, uid: Date.now() + '' + Math.random().toString(36).slice(2, 6) });
      toast(`${p.name} adicionado ao carrinho.`);
    }
    save(); $('customModal').classList.add('hidden'); renderCart(); openCart();
  }

  // ---------- Carrinho ----------
  const bk = () => (window.CD_BACKEND && window.CD_BACKEND.ready() ? window.CD_BACKEND : null);
  function totals() {
    const sub = cart.reduce((s, c) => s + unit(prod(c.pid), c) * c.qty, 0);
    const disc = coupon ? Math.min(sub, coupon.type === 'percent' ? Math.round(sub * coupon.value) / 100 : coupon.value) : 0;
    const b = bk(), st = b ? b.settings() : { delivery_fee: C.deliveryFee, cashback_max_use_percent: 100 };
    const fee = cart.length ? st.delivery_fee : 0;
    const cb = useCb && b && b.user() ? Math.max(0, Math.min(b.balance(), Math.round((sub - disc) * st.cashback_max_use_percent) / 100)) : 0;
    return { sub, disc, fee, cb, total: sub - disc - cb + fee };
  }
  const cbRow = () => { const b = bk(); return !b ? '' : b.user() ? (b.balance() > 0 ? `<button class="cd-opt ${useCb ? 'on' : ''}" data-cb="1" style="margin-top:.6rem">Usar cashback · saldo ${fmt(b.balance())}</button>` : '') : '<p class="cd-meta" style="margin-top:.5rem">Entre na sua conta para usar cupons e cashback.</p>'; };
  const openCart = () => { $('cartModal').classList.remove('hidden'); };
  const PAY = { pix: 'Pix', credito: 'Cartão de crédito', debito: 'Cartão de débito', boleto: 'Boleto bancário' };
  function renderCart() {
    const n = cart.reduce((s, c) => s + c.qty, 0), badge = $('cartCount');
    badge.textContent = n; badge.classList.toggle('hidden', !n);
    const v = $('cartView');
    if (done) {
      v.innerHTML = `<div class="cd-done"><h3>Pedido recebido</h3>${done.demo ? '<p class="cd-demo">DEMONSTRAÇÃO: nenhum pagamento foi processado e o pedido não foi enviado à cafeteria.</p>' : '<p class="cd-demo">Pedido registrado. Pagamento pendente de confirmação pela cafeteria.</p>'}
        <p><b>${esc(done.id)}</b> · ${PAY[done.pay]} · ${fmt(done.total)}</p>${done.gift ? `<p class="cd-gift">🎁 ${esc(C.gift.text)}</p>` : ''}
        <ul>${done.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
        <button class="cd-cta" data-close="1">Fechar</button></div>`;
      return;
    }
    const t = totals();
    v.innerHTML = `<div class="cd-head"><h3>Seu carrinho</h3><button id="closeCart" data-close="1" aria-label="Fechar"><i class="fas fa-times"></i></button></div>
      ${!cart.length ? '<p class="cd-empty">Seu carrinho está vazio.</p>' : `
      <div class="cd-lines">${cart.map((c) => { const p = prod(c.pid), u = unit(p, c);
        return `<div class="cd-line"><div><b>${p.name}</b><p class="cd-meta">${O.sizes[c.size].label} (${O.sizes[c.size].ml}) · ${O.temps[c.temp]}</p>
        <p class="cd-meta">${pk(c)}</p><p class="cd-meta">${O.sugar[c.sugar]}${c.milk ? ' · Leite ' + O.milk[c.milk][0].toLowerCase() : ''}</p>
        <p class="cd-meta">${fmt(u)} cada</p>
        <div class="cd-qty sm"><button data-cq="${c.uid}" data-d="-1">−</button><b>${c.qty}</b><button data-cq="${c.uid}" data-d="1">+</button>
        <button class="cd-link" data-edit="${c.uid}">Editar</button><button class="cd-link" data-rm="${c.uid}">Remover</button></div></div>
        <b>${fmt(u * c.qty)}</b></div>`; }).join('')}</div>
      ${C.gift.enabled ? `<p class="cd-gift">🎁 ${esc(C.gift.text)}</p>` : ''}
      <div class="cd-coupon"><input id="couponInput" placeholder="Cupom" value="${coupon ? esc(coupon.code) : ''}" ${coupon ? 'disabled' : ''}>
        <button data-coupon="${coupon ? 'rm' : 'add'}">${coupon ? 'Remover' : 'Aplicar'}</button></div>
      ${cbRow()}
      <div class="cd-sum"><span>Subtotal</span><span>${fmt(t.sub)}</span>
        ${coupon ? `<span>Desconto (${esc(coupon.code)})</span><span>− ${fmt(t.disc)}</span>` : ''}
        ${t.cb ? `<span>Cashback usado</span><span>− ${fmt(t.cb)}</span>` : ''}<span>Entrega</span><span>${fmt(t.fee)}</span><span>Brinde</span><span>Grátis</span>
        <b>Total</b><b id="cartTotal">${fmt(t.total)}</b></div>
      <h4>Seus dados</h4><div class="cd-form"><input data-f="name" placeholder="Nome" value="${esc(cust.name)}"><input data-f="phone" placeholder="Telefone" inputmode="tel" value="${esc(cust.phone)}"><input data-f="address" placeholder="Endereço de entrega" value="${esc(cust.address)}"></div>
      <h4>Pagamento</h4><div class="cd-row">${Object.entries(PAY).map(([k, l]) => `<button class="cd-opt ${pay === k ? 'on' : ''}" data-pay="${k}">${l}</button>`).join('')}</div>
      ${!C.payments.gatewayConfigured ? `<p class="cd-demo">${bk() ? 'Gateway de pagamento não configurado: o pedido é registrado com pagamento pendente e a cafeteria confirma o pagamento.' : 'Fluxo demonstrativo: nenhum gateway de pagamento está configurado, então nenhuma cobrança real será feita.'}</p>` : ''}
      <button class="cd-cta" id="checkoutBtn" data-checkout="1">Finalizar pedido · ${fmt(t.total)}</button>`}
      <button class="cd-link wa" data-wa="1"><i class="fab fa-whatsapp"></i> Dúvidas sobre o pedido? Fale no WhatsApp</button>`;
  }
  const describe = (c) => `${c.qty}× ${prod(c.pid).name} — ${O.sizes[c.size].label}, ${O.temps[c.temp]}${c.temp === 'hot' ? ', copo ' + O.cups[c.cup || 'kraft'].toLowerCase() + ', tampa ' + O.lids[c.lid || 'black'].toLowerCase() : ''}, ${O.sugar[c.sugar]}${c.milk ? ', leite ' + O.milk[c.milk][0].toLowerCase() : ''}`;
  async function checkout() {
    if (busy) return;
    if (!cart.length) return toast('Adicione itens ao carrinho.', true);
    if (cust.name.trim().length < 2) return toast('Informe seu nome.', true);
    if (cust.phone.replace(/\D/g, '').length < 10) return toast('Informe um telefone válido com DDD.', true);
    if (cust.address.trim().length < 6) return toast('Informe o endereço de entrega.', true);
    if (!pay) return toast('Escolha a forma de pagamento.', true);
    for (const c of cart) { const p = prod(c.pid); if (!p || !p.sizes[c.temp] || !p.sizes[c.temp].includes(c.size)) return toast('Há item inválido no carrinho.', true); }
    const t = totals(), b = bk(), lines = cart.map(describe);
    if (b) {
      if (!b.user()) { toast('Entre na sua conta para finalizar o pedido.', true); return $('loginModal').classList.remove('hidden'); }
      busy = true;
      try {
        const r = await b.placeOrder({ p_name: cust.name, p_phone: cust.phone, p_address: cust.address, p_payment: pay,
          p_items: cart.map((c) => ({ catalog_key: c.pid, qty: c.qty, size: c.size, temp: c.temp, milk: c.milk, sugar: c.sugar, cup: c.cup, lid: c.lid })),
          p_coupon: coupon ? coupon.code : null, p_use_cashback: useCb });
        done = { id: String(r.order_id).slice(0, 8).toUpperCase(), pay, total: Number(r.total), gift: C.gift.enabled, demo: false, lines, oid: r.order_id };
      } catch (e) { busy = false; return toast((e && e.message) || 'Não foi possível registrar o pedido.', true); }
      busy = false;
    } else {
      done = { id: 'DEMO-' + Date.now().toString().slice(-6), pay, total: t.total, gift: C.gift.enabled, demo: true, lines };
      const orders = load('cd_orders_demo', []); orders.push({ ...done, at: new Date().toISOString() });
      localStorage.setItem('cd_orders_demo', JSON.stringify(orders));
    }
    cart = []; coupon = null; useCb = false; save(); renderCart();
    if (b && C.payments.gatewayConfigured && done && !done.demo) { $('cartModal').classList.add('hidden'); b.pay(done.oid, pay, { id: done.id, gift: done.gift }); }
  }
  async function applyCoupon() {
    const code = ($('couponInput').value || '').trim().toUpperCase(), b = bk();
    if (!code) return toast('Digite um cupom.', true);
    if (b) {
      if (!b.user()) return toast('Entre na sua conta para usar cupons.', true);
      try {
        const r = await b.validateCoupon(code, totals().sub);
        if (!r.valid) return toast(r.message, true);
        coupon = { code: r.code, type: r.type, value: Number(r.value) };
      } catch (e) { return toast((e && e.message) || 'Erro ao validar cupom.', true); }
      toast('Cupom aplicado!'); return renderCart();
    }
    const c = C.coupons[code];
    if (!c) return toast('Cupom inválido.', true);
    coupon = { code, ...c }; toast(`Cupom aplicado: ${c.label}`); renderCart();
  }

  // ---------- Eventos ----------
  document.addEventListener('click', (e) => {
    const g = (a) => e.target.closest(`[${a}]`), d = (el, a) => el.getAttribute(a);
    let el;
    if ((el = g('data-cat'))) { cat = d(el, 'data-cat'); renderCatalog(); }
    else if ((el = g('data-open'))) openCustom(d(el, 'data-open'));
    else if ((el = g('data-set'))) {
      const k = d(el, 'data-set'), v = d(el, 'data-val'), p = prod(draft.pid); draft[k] = v;
      if (k === 'temp' && !p.sizes[v].includes(draft.size)) draft.size = p.sizes[v][0];
      renderCustom();
    }
    else if ((el = g('data-q'))) { draft.qty = Math.min(20, Math.max(1, draft.qty + +d(el, 'data-q'))); renderCustom(); }
    else if (g('data-confirm')) confirmCustom();
    else if ((el = g('data-cq'))) { const c = cart.find((x) => x.uid === d(el, 'data-cq')); c.qty += +d(el, 'data-d'); if (c.qty < 1) cart = cart.filter((x) => x !== c); save(); renderCart(); }
    else if ((el = g('data-rm'))) { cart = cart.filter((x) => x.uid !== d(el, 'data-rm')); save(); renderCart(); toast('Item removido.'); }
    else if ((el = g('data-edit'))) { const c = cart.find((x) => x.uid === d(el, 'data-edit')); openCustom(c.pid, c.uid); }
    else if ((el = g('data-coupon'))) { if (d(el, 'data-coupon') === 'rm') { coupon = null; renderCart(); } else applyCoupon(); }
    else if ((el = g('data-pay'))) { pay = d(el, 'data-pay'); renderCart(); }
    else if (g('data-cb')) { useCb = !useCb; renderCart(); }
    else if (g('data-checkout')) checkout();
    else if (g('data-wa') || e.target.closest('#waFloat') || e.target.closest('#footerWhats')) { e.preventDefault(); openWa(); }
    else if (g('data-close')) { done = null; $('cartModal').classList.add('hidden'); renderCart(); }
    else if (e.target.closest('#closeCustom') || e.target === $('customModal')) $('customModal').classList.add('hidden');
    else if (e.target === $('cartModal')) { done = null; $('cartModal').classList.add('hidden'); renderCart(); }
  });
  document.addEventListener('cd:auth', () => renderCart());
  document.addEventListener('input', (e) => { const f = e.target.getAttribute && e.target.getAttribute('data-f'); if (f) cust[f] = e.target.value; });
  document.addEventListener('DOMContentLoaded', () => {
    $('cartBtn').addEventListener('click', () => { done = null; renderCart(); openCart(); });
    renderCatalog(); renderCart();
    document.querySelectorAll('footer a[href="#"]').forEach((a) => {
      const k = ['instagram', 'facebook', 'twitter'].find((n) => a.innerHTML.includes(n));
      const url = k && C.social[k];
      url ? (a.href = url, a.target = '_blank', a.rel = 'noopener') : a.remove();
    });
  });
})();

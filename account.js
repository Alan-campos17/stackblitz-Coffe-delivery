// Etapa 2: conta, cashback, avaliações e detalhes. Sem Supabase configurado (config.js), tudo segue em modo demonstrativo.
(function () {
  const C = window.CAFE_CONFIG, P = window.CAFE_CATALOG, O = window.CAFE_OPTIONS, { toast, fmt, esc } = window.CD;
  const ready = !!(C.supabaseUrl && C.supabaseAnonKey && window.supabase);
  const sb = ready ? window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey) : null;
  let user = null, balance = 0, ratings = {};
  const settings = { delivery_fee: C.deliveryFee, cashback_rate_percent: 0, cashback_max_use_percent: 100 };
  const $ = (id) => document.getElementById(id);
  const ST = { novo: 'Novo', preparando: 'Preparando', entrega: 'Em entrega', entregue: 'Entregue', cancelado: 'Cancelado' };
  const KIND = { earn: 'Cashback recebido', spend: 'Cashback usado', refund_spend: 'Cashback devolvido (cancelamento)', reverse_earn: 'Cashback estornado' };
  const ERR = [[/invalid login credentials/i, 'E-mail ou senha incorretos.'], [/already registered|already been registered/i, 'Este e-mail já tem conta. Use Entrar.'],
    [/email not confirmed/i, 'Confirme seu e-mail pelo link que enviamos antes de entrar.'], [/at least \d+ characters/i, 'A senha precisa ter pelo menos 6 caracteres.'],
    [/rate limit|only request this after/i, 'Muitas tentativas. Aguarde alguns minutos e tente de novo.'], [/signups? not allowed|signup.*disabled/i, 'Cadastro desativado no momento.'],
    [/invalid format|unable to validate email/i, 'E-mail inválido.'], [/failed to fetch|network/i, 'Sem conexão com o servidor. Tente de novo.']];
  const ptErr = (m) => { const f = ERR.find(([re]) => re.test(m || '')); return f ? f[1] : m || 'Erro inesperado.'; };
  const fail = (e) => toast(ptErr(e && e.message), true);
  const date = (d) => new Date(d).toLocaleDateString('pt-BR');

  async function refresh() {
    if (!ready) return;
    const s = await sb.auth.getSession(); user = s.data.session ? s.data.session.user : null;
    const st = await sb.from('shop_settings').select('key,value'); (st.data || []).forEach((r) => (settings[r.key] = Number(r.value)));
    balance = 0; if (user) { const b = await sb.rpc('my_cashback_balance'); balance = Number(b.data || 0); }
    const btn = $('loginBtn'); if (btn) btn.innerHTML = user ? '<i class="fas fa-user mr-2"></i>Minha conta' : btn.dataset.orig;
    document.dispatchEvent(new Event('cd:auth'));
  }
  const creds = (f) => ({ email: f.querySelector('input[type="email"]').value.trim(), password: f.querySelector('input[type="password"]').value });
  async function signIn(f) {
    const r = await sb.auth.signInWithPassword(creds(f)); if (r.error) return fail(r.error), false;
    toast('Login realizado!'); await refresh(); return true;
  }
  async function signUp(f) {
    const c = creds(f); if (!c.email || c.password.length < 6) return toast('Informe e-mail e senha com 6+ caracteres.', true), false;
    const r = await sb.auth.signUp(c); if (r.error) return fail(r.error), false;
    toast(r.data.session ? 'Conta criada!' : 'Conta criada! Confirme seu e-mail para entrar.'); await refresh(); return !!r.data.session;
  }

  // ----- avaliações -----
  function paint() {
    document.querySelectorAll('[data-rate]').forEach((el) => {
      const r = ratings[el.dataset.rate];
      el.textContent = r ? `★ ${r.avg_rating} (${r.total} avaliaç${r.total > 1 ? 'ões' : 'ão'})` : '☆ Ainda sem avaliações';
    });
  }
  async function loadRatings() { if (!ready) return; const r = await sb.from('product_ratings').select('*'); (r.data || []).forEach((x) => (ratings[x.catalog_key] = x)); paint(); }

  // ----- modais -----
  function modal(id) {
    let m = $(id); if (m) return m;
    m = document.createElement('div'); m.id = id; m.className = 'cd-modal hidden'; m.innerHTML = '<div class="cd-panel"></div>'; document.body.appendChild(m); return m;
  }
  const panel = (m) => m.firstChild;
  const closeBtn = (id) => `<button class="cd-x" data-hide="${id}" aria-label="Fechar"><i class="fas fa-times"></i></button>`;

  async function openDetail(id) {
    const p = P.find((x) => x.id === id), m = modal('detailModal'), t = p.sizes.hot ? 'hot' : 'iced';
    let revs = [];
    if (ready) { const r = await sb.from('public_reviews').select('rating,comment,author_name,created_at').eq('catalog_key', id).order('created_at', { ascending: false }).limit(10); revs = r.data || []; }
    const r = ratings[id];
    panel(m).innerHTML = `<div class="cd-head"><h3>${esc(p.name)}</h3>${closeBtn('detailModal')}</div>
      <div class="cd-cup">${window.cupSVG(t, p.sizes[t][0], p.color, { cup: 'kraft', lid: 'black' })}</div>
      <p>${esc(p.desc)}</p><p class="cd-meta"><b>Ingredientes:</b> ${esc(p.ingredients)}</p>
      <div class="cd-chips">${p.traits.map((x) => `<span>${esc(x)}</span>`).join('')}</div>
      <p class="cd-meta">${r ? `★ ${r.avg_rating} · ${r.total} avaliações` : '☆ Ainda sem avaliações'}</p>
      ${revs.map((v) => `<div class="cd-line"><div><b>${'★'.repeat(v.rating)}${'☆'.repeat(5 - v.rating)}</b> <span class="cd-meta">${esc(v.author_name || 'Cliente')} · ${date(v.created_at)}</span>${v.comment ? `<p>${esc(v.comment)}</p>` : ''}</div></div>`).join('')}
      <button class="cd-cta" data-open="${p.id}">Personalizar e pedir</button>`;
    m.classList.remove('hidden');
  }

  async function openAccount() {
    const m = modal('acctModal'); m.classList.remove('hidden'); panel(m).innerHTML = '<p class="cd-empty">Carregando…</p>';
    const [o, l] = await Promise.all([
      sb.from('orders').select('id,status,payment_method,total_amount,created_at,order_items(products(name,catalog_key)),order_payments(status)').order('created_at', { ascending: false }).limit(20),
      sb.from('cashback_ledger').select('kind,amount,created_at').order('created_at', { ascending: false }).limit(20)]);
    await refresh();
    panel(m).innerHTML = `<div class="cd-head"><h3>Minha conta</h3>${closeBtn('acctModal')}</div><p class="cd-meta">${esc(user.email)}</p>
      <div class="cd-gift">Saldo de cashback: <b>${fmt(balance)}</b>${settings.cashback_rate_percent > 0 ? ` · ${settings.cashback_rate_percent}% de volta nos pedidos entregues` : ''}</div>
      <h4>Meus pedidos</h4>${!(o.data || []).length ? '<p class="cd-meta">Você ainda não fez pedidos.</p>' : o.data.map((x) => {
        const items = [...new Map(x.order_items.map((i) => [i.products.catalog_key, i.products.name]))];
        const ps = [].concat(x.order_payments || [])[0], pst = ps && ps.status;
        return `<div class="cd-line" style="display:block"><b>${date(x.created_at)} · ${ST[x.status]} · ${fmt(Number(x.total_amount))}</b>
          ${pst ? `<p class="cd-meta">${PAYST[pst] || pst}${C.payments.gatewayConfigured && x.status !== 'cancelado' && pst !== 'approved' && Number(x.total_amount) > 0 ? ` <button class="cd-link" data-payretry="${x.id}|${x.payment_method}">Pagar agora</button>` : ''}</p>` : ''}
          ${items.map(([k, n]) => `<p class="cd-meta">${esc(n)} ${x.status === 'entregue' ? `<button class="cd-link" data-rv="${x.id}|${k}">Avaliar</button>` : ''}</p><div id="rf-${x.id}-${k}"></div>`).join('')}</div>`; }).join('')}
      <h4>Histórico de cashback</h4>${!(l.data || []).length ? '<p class="cd-meta">Sem movimentações.</p>' : l.data.map((x) => `<p class="cd-meta">${date(x.created_at)} · ${KIND[x.kind]} · ${Number(x.amount) > 0 ? '+' : '−'} ${fmt(Math.abs(Number(x.amount)))}</p>`).join('')}
      <button class="cd-link wa" data-logout="1">Sair da conta</button>`;
  }


  // ----- pagamento (Mercado Pago via Edge Functions) -----
  const PAYST = { pending: 'Pagamento pendente', approved: 'Pago', rejected: 'Pagamento recusado', cancelled: 'Pagamento cancelado', refunded: 'Reembolsado' };
  let timer = null, lastMeta = null;
  const stopPoll = () => { clearInterval(timer); timer = null; };
  function payView(html) { const m = modal('payModal'); panel(m).innerHTML = `<div class="cd-head"><h3>Pagamento</h3>${closeBtn('payModal')}</div>${html}`; m.classList.remove('hidden'); }
  const paidHtml = () => `<div class="cd-done"><h3>Pagamento confirmado ✅</h3><p>Obrigado! Seu pedido já está com a cafeteria.</p>${lastMeta && lastMeta.gift ? `<p class="cd-gift">🎁 ${esc(C.gift.text)}</p>` : ''}<button class="cd-cta" data-hide="payModal">Fechar</button></div>`;
  async function errMsg(error, data) {
    if (data && data.error) return data.error;
    try { const j = await error.context.json(); if (j.error) return j.error; } catch (e) { /* sem corpo */ }
    return 'Não foi possível iniciar o pagamento. Tente novamente.';
  }
  function poll(orderId) {
    stopPoll(); let n = 0;
    const check = async () => {
      const r = await sb.from('order_payments').select('status').eq('order_id', orderId).maybeSingle();
      if (r.data && r.data.status === 'approved') { stopPoll(); payView(paidHtml()); refresh(); }
    };
    check(); timer = setInterval(() => { if (++n > 450) return stopPoll(); check(); }, 4000);  // ~30 min, igual à validade do Pix
  }
  async function pay(orderId, method, meta) {
    lastMeta = meta || null; stopPoll(); payView('<p class="cd-empty">Iniciando pagamento…</p>');
    const r = await sb.functions.invoke('create-payment', { body: { order_id: orderId, method } });
    if (r.error || !r.data || r.data.error) return payView(`<p class="cd-demo">${esc(await errMsg(r.error, r.data))}</p><p class="cd-meta">Seu pedido foi registrado. Você pode tentar pagar novamente.</p><button class="cd-cta" data-payretry="${orderId}|${method}">Tentar novamente</button>`);
    const d = r.data;
    if (d.kind === 'paid') return payView(paidHtml());
    if (d.kind === 'redirect') return payView(`<p>Você será levado ao ambiente seguro do Mercado Pago para concluir o pagamento. Os dados do cartão nunca passam por este site.</p><a class="cd-cta" style="display:block;text-align:center" href="${esc(d.url)}" rel="noopener">Ir para o pagamento</a>`);
    payView(`${meta ? `<p class="cd-meta">Pedido ${esc(meta.id)} registrado · Pix</p>` : ''}<img class="cd-qr" alt="QR Code Pix" src="data:image/png;base64,${esc(d.qr_base64)}">
      <p class="cd-meta" style="text-align:center">Ou use o Pix copia e cola:</p><input id="pixCode" readonly value="${esc(d.qr_code)}">
      <button class="cd-cta" data-pixcopy="1">Copiar código</button><p class="cd-demo">Aguardando pagamento… esta tela atualiza sozinha. Código válido até ${new Date(d.expires_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.</p>`);
    poll(orderId);
  }
  async function handleReturn(orderId, res) {
    if (res === 'erro') {
      const o = await sb.from('orders').select('payment_method').eq('id', orderId).maybeSingle();
      return payView(`<p class="cd-demo">O pagamento não foi concluído.</p><button class="cd-cta" data-payretry="${orderId}|${(o.data && o.data.payment_method) || 'pix'}">Tentar novamente</button>`);
    }
    payView(res === 'pendente' ? '<p>Pagamento em análise ou aguardando (ex.: boleto). Avisaremos aqui quando for confirmado.</p>' : '<p class="cd-empty">Confirmando seu pagamento…</p>');
    poll(orderId);
  }

  document.addEventListener('click', async (e) => {
    const g = (a) => e.target.closest(`[${a}]`); let el;
    if ((el = g('data-detail'))) openDetail(el.dataset.detail);
    else if (g('data-open') && e.target.closest('#detailModal')) $('detailModal').classList.add('hidden');
    else if ((el = g('data-hide'))) { if (el.dataset.hide === 'payModal') stopPoll(); $(el.dataset.hide).classList.add('hidden'); }
    else if (e.target.classList && e.target.classList.contains('cd-modal') && (e.target.id === 'detailModal' || e.target.id === 'acctModal' || e.target.id === 'payModal')) { if (e.target.id === 'payModal') stopPoll(); e.target.classList.add('hidden'); }
    else if ((el = g('data-rv'))) {
      const [oid, k] = el.dataset.rv.split('|'), box = $(`rf-${oid}-${k}`);
      box.innerHTML = `<select id="rvRating" class="cd-sel">${[5, 4, 3, 2, 1].map((n) => `<option value="${n}">${'★'.repeat(n)} (${n})</option>`).join('')}</select>
        <input id="rvText" maxlength="500" placeholder="Comentário (opcional)"><button class="cd-link" data-rvsend="${oid}|${k}">Enviar avaliação</button>`;
    } else if ((el = g('data-rvsend'))) {
      const [oid, k] = el.dataset.rvsend.split('|');
      const r = await sb.rpc('submit_review', { p_order_id: oid, p_catalog_key: k, p_rating: +$('rvRating').value, p_comment: $('rvText').value });
      if (r.error) return fail(r.error);
      toast('Avaliação enviada. Obrigado!'); loadRatings(); openAccount();
    } else if ((el = g('data-payretry'))) { const [oid, m] = el.dataset.payretry.split('|'); $('acctModal') && $('acctModal').classList.add('hidden'); pay(oid, m, null);
    } else if (g('data-pixcopy')) {
      const i = $('pixCode'); try { await navigator.clipboard.writeText(i.value); } catch (x) { i.select(); document.execCommand('copy'); } toast('Código Pix copiado!');
    } else if (g('data-logout')) { await sb.auth.signOut(); $('acctModal').classList.add('hidden'); await refresh(); toast('Você saiu da conta.'); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.detail) openDetail(e.target.dataset.detail); });
  document.addEventListener('cd:catalog', paint);

  window.CD_BACKEND = {
    ready: () => ready, user: () => user, balance: () => balance, settings: () => settings, signIn, signUp, openAccount, pay,
    async validateCoupon(code, sub) { const r = await sb.rpc('validate_coupon', { p_code: code, p_subtotal: sub }); if (r.error) throw r.error; return r.data; },
    async placeOrder(p) { const r = await sb.rpc('place_order', p); if (r.error) throw r.error; await refresh(); return r.data; }
  };
  document.addEventListener('DOMContentLoaded', () => {
    const btn = $('loginBtn'); if (btn) btn.dataset.orig = btn.innerHTML;
    if (ready) {
      const f = $('loginForm'), s = f.querySelector('button[type="submit"]');
      s.insertAdjacentHTML('afterend', '<button type="button" id="signupBtn" class="cd-link" style="display:block;margin:.75rem auto 0">Criar conta</button>');
      $('signupBtn').addEventListener('click', async () => { if (await signUp(f)) { $('loginModal').classList.add('hidden'); f.reset(); } });
      sb.auth.onAuthStateChange(() => refresh());
    }
    const q = new URLSearchParams(location.search), rOid = q.get('pedido'), rRes = q.get('pagamento');
    if (ready && rOid && rRes) history.replaceState(null, '', location.pathname);
    refresh().then(() => { if (ready && rOid && rRes && user) handleReturn(rOid, rRes); }); loadRatings(); paint();
  });
})();

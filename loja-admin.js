// Gestão da loja online: pedidos/pagamentos, cupons, cashback/entrega e avaliações. Permissões reais ficam no banco (RLS).
(function () {
  const C = window.CAFE_CONFIG || {}, P = window.CAFE_CATALOG || [];
  const url = C.supabaseUrl || localStorage.getItem('SUPABASE_URL'), key = C.supabaseAnonKey || localStorage.getItem('SUPABASE_KEY');
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (v) => 'R$ ' + Number(v || 0).toFixed(2).replace('.', ',');
  const dt = (d) => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const toast = (m, bad) => { const d = document.createElement('div'); d.textContent = m; if (bad) d.className = 'bad'; $('laToast').appendChild(d); setTimeout(() => d.remove(), 3000); };
  const msg = (h) => { $('laMsg').innerHTML = h; $('laMsg').classList.remove('hidden'); $('laApp').classList.add('hidden'); $('laLogin').classList.add('hidden'); };
  const ST = ['novo', 'preparando', 'entrega', 'entregue', 'cancelado'];
  const PST = { pending: ['Pagamento pendente', 'wait'], approved: ['Pago', 'ok'], rejected: ['Recusado', 'bad'], cancelled: ['Cancelado', 'bad'], refunded: ['Reembolsado', 'bad'] };
  let sb, role = null, tab = 'orders', filter = 'todos';

  if (!url || !key || !window.supabase) { document.addEventListener('DOMContentLoaded', () => msg('<b>Supabase não configurado.</b> Preencha <code>supabaseUrl</code> e <code>supabaseAnonKey</code> em <code>config.js</code>.')); return; }
  sb = window.supabase.createClient(url, key);

  async function boot() {
    const s = await sb.auth.getSession();
    if (!s.data.session) { $('laLogin').classList.remove('hidden'); $('laApp').classList.add('hidden'); $('laLogout').classList.add('hidden'); return; }
    $('laLogout').classList.remove('hidden'); $('laLogin').classList.add('hidden');
    const r = await sb.from('user_roles').select('role').eq('user_id', s.data.session.user.id).maybeSingle();
    role = r.data && r.data.role;
    if (role !== 'admin' && role !== 'funcionario') return msg('<b>Sem permissão.</b> Esta conta não é da equipe. Peça a um administrador para liberar seu acesso.');
    $('laMsg').classList.add('hidden'); $('laApp').classList.remove('hidden'); show();
  }
  function show() {
    const tabs = [['orders', 'Pedidos e pagamentos']].concat(role === 'admin' ? [['coupons', 'Cupons'], ['settings', 'Cashback e entrega'], ['reviews', 'Avaliações']] : []);
    $('laTabs').innerHTML = tabs.map(([k, l]) => `<button class="la-tab ${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('');
    ({ orders: ordersTab, coupons: couponsTab, settings: settingsTab, reviews: reviewsTab }[tab])();
  }

  // ----- pedidos e pagamentos -----
  async function ordersTab() {
    const r = await sb.from('orders').select('id,created_at,customer_name,customer_phone,status,total_amount,payment_method,coupon_code,discount_amount,cashback_used,order_payments(status,status_detail,provider)').order('created_at', { ascending: false }).limit(100);
    if (r.error) return ($('laBody').innerHTML = `<div class="la-card">Erro ao carregar: ${esc(r.error.message)}</div>`);
    const pst = (o) => [].concat(o.order_payments || [])[0] || { status: 'pending' };
    const list = (r.data || []).filter((o) => filter === 'todos' || (filter === 'pendente' && o.status !== 'cancelado' && pst(o).status !== 'approved') || (filter === 'andamento' && ['novo', 'preparando', 'entrega'].includes(o.status)) || o.status === filter);
    $('laBody').innerHTML = `<div class="la-card"><label class="text-sm">Filtro </label><select id="laFilter" class="la-in" style="width:auto">${[['todos', 'Todos'], ['pendente', 'Pagamento pendente'], ['andamento', 'Em andamento'], ['entregue', 'Entregues'], ['cancelado', 'Cancelados']].map(([k, l]) => `<option value="${k}" ${filter === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <p class="text-xs text-gray-600 mt-2">Marcar como <b>entregue</b> libera o cashback e as avaliações do cliente. <b>Cancelar</b> devolve o cashback usado.</p></div>
      ${list.map((o) => { const p = pst(o), b = PST[p.status] || [p.status, '']; return `<div class="la-card">
        <div class="flex justify-between flex-wrap gap-2"><b>#${esc(o.id.slice(0, 8).toUpperCase())} · ${esc(o.customer_name)}</b><span>${fmt(o.total_amount)}</span></div>
        <p class="text-sm text-gray-600">${dt(o.created_at)} · ${esc(o.customer_phone || '')} · ${esc(o.payment_method || '')}${o.coupon_code ? ' · cupom ' + esc(o.coupon_code) : ''}${Number(o.cashback_used) > 0 ? ' · cashback ' + fmt(o.cashback_used) : ''}</p>
        <div class="flex flex-wrap gap-2 items-center mt-2"><select class="la-in" style="width:auto" data-status="${o.id}">${ST.map((s) => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
          <span class="la-badge ${b[1]}">${b[0]}</span>${p.status_detail === 'paid_after_cancel' ? '<span class="la-badge bad">Pago após cancelar: estornar no Mercado Pago</span>' : ''}${p.status_detail === 'amount_mismatch' ? '<span class="la-badge bad">Valor pago diferente: conferir</span>' : ''}
          ${p.status !== 'approved' && o.status !== 'cancelado' ? `<button class="la-btn sec" data-confirm="${o.id}">Confirmar pagamento manualmente</button>` : ''}</div></div>`; }).join('') || '<div class="la-card">Nenhum pedido neste filtro.</div>'}`;
  }

  // ----- cupons -----
  async function couponsTab() {
    const r = await sb.from('coupons').select('*').order('created_at', { ascending: false });
    $('laBody').innerHTML = `<div class="la-card"><h3 class="font-bold mb-2">Novo cupom</h3><div class="la-grid" id="cpForm">
      <label class="text-xs">Código<input class="la-in" id="cpCode" maxlength="20" placeholder="BEMVINDO10"></label>
      <label class="text-xs">Tipo<select class="la-in" id="cpType"><option value="percent">Percentual (%)</option><option value="fixed">Valor fixo (R$)</option></select></label>
      <label class="text-xs">Valor<input class="la-in" id="cpValue" type="number" step="0.01" min="0.01"></label>
      <label class="text-xs">Pedido mínimo (R$)<input class="la-in" id="cpMin" type="number" step="0.01" min="0" value="0"></label>
      <label class="text-xs">Limite de usos<input class="la-in" id="cpMax" type="number" min="1" placeholder="sem limite"></label>
      <label class="text-xs">Validade<input class="la-in" id="cpExp" type="date"></label>
      <button class="la-btn" data-newcoupon="1">Criar</button></div></div>
      ${(r.data || []).map((c) => `<div class="la-card flex flex-wrap justify-between gap-2 items-center"><div><b>${esc(c.code)}</b> · ${c.type === 'percent' ? Number(c.value) + '%' : fmt(c.value)}${Number(c.min_order) > 0 ? ' · mín. ' + fmt(c.min_order) : ''}
        <p class="text-xs text-gray-600">Usos: ${c.uses}${c.max_uses ? '/' + c.max_uses : ''}${c.expires_at ? ' · válido até ' + new Date(c.expires_at).toLocaleDateString('pt-BR') : ''}</p></div>
        <div class="flex gap-2"><span class="la-badge ${c.active ? 'ok' : 'bad'}">${c.active ? 'Ativo' : 'Desativado'}</span><button class="la-btn sec" data-togglecoupon="${esc(c.code)}|${c.active}">${c.active ? 'Desativar' : 'Ativar'}</button><button class="la-btn del" data-delcoupon="${esc(c.code)}">Apagar</button></div></div>`).join('') || '<div class="la-card">Nenhum cupom criado.</div>'}`;
  }
  async function newCoupon() {
    const code = $('cpCode').value.trim().toUpperCase(), type = $('cpType').value, value = Number($('cpValue').value), min = Number($('cpMin').value || 0), max = $('cpMax').value ? parseInt($('cpMax').value, 10) : null, exp = $('cpExp').value;
    if (!/^[A-Z0-9_-]{3,20}$/.test(code)) return toast('Código: 3 a 20 letras/números (sem espaços).', true);
    if (!(value > 0) || (type === 'percent' && value > 100)) return toast('Valor inválido (percentual de 0 a 100).', true);
    if (min < 0 || (max !== null && max < 1)) return toast('Mínimo ou limite inválido.', true);
    const r = await sb.from('coupons').insert({ code, type, value, min_order: min, max_uses: max, expires_at: exp ? new Date(exp + 'T23:59:59-03:00').toISOString() : null });
    r.error ? toast(r.error.code === '23505' ? 'Já existe um cupom com esse código.' : r.error.message, true) : (toast('Cupom criado.'), couponsTab());
  }

  // ----- cashback e entrega -----
  async function settingsTab() {
    const [s, l] = await Promise.all([sb.from('shop_settings').select('key,value'), sb.from('cashback_ledger').select('amount').limit(20000)]);
    const v = {}; (s.data || []).forEach((x) => (v[x.key] = Number(x.value)));
    const open = (l.data || []).reduce((a, x) => a + Number(x.amount), 0);
    $('laBody').innerHTML = `<div class="la-card"><h3 class="font-bold mb-2">Regras da loja</h3><div class="la-grid">
      <label class="text-xs">Taxa de entrega (R$)<input class="la-in" id="stFee" type="number" step="0.01" min="0" value="${v.delivery_fee ?? 5}"></label>
      <label class="text-xs">Cashback (% do pedido entregue)<input class="la-in" id="stRate" type="number" step="0.1" min="0" max="100" value="${v.cashback_rate_percent ?? 0}"></label>
      <label class="text-xs">Máx. do pedido pago com cashback (%)<input class="la-in" id="stMax" type="number" step="1" min="0" max="100" value="${v.cashback_max_use_percent ?? 100}"></label>
      <button class="la-btn" data-savesettings="1">Salvar</button></div>
      <p class="text-xs text-gray-600 mt-3">Cashback 0% = desligado. A regra vale para pedidos entregues depois de salvar. Saldo de cashback em aberto com todos os clientes: <b>${fmt(open)}</b>.</p></div>`;
  }
  async function saveSettings() {
    const rows = [['delivery_fee', Number($('stFee').value), 0, 1000], ['cashback_rate_percent', Number($('stRate').value), 0, 100], ['cashback_max_use_percent', Number($('stMax').value), 0, 100]];
    for (const [k, n, lo, hi] of rows) if (!Number.isFinite(n) || n < lo || n > hi) return toast(`Valor inválido em ${k} (${lo} a ${hi}).`, true);
    const r = await sb.from('shop_settings').upsert(rows.map(([k, n]) => ({ key: k, value: n })), { onConflict: 'key' });
    r.error ? toast(r.error.message, true) : toast('Configurações salvas.');
  }

  // ----- avaliações -----
  async function reviewsTab() {
    const r = await sb.from('reviews').select('id,catalog_key,rating,comment,author_name,created_at').order('created_at', { ascending: false }).limit(50);
    const nm = (k) => (P.find((p) => p.id === k) || {}).name || 'Produto ' + k;
    $('laBody').innerHTML = (r.data || []).map((x) => `<div class="la-card flex justify-between gap-2"><div><b>${esc(nm(x.catalog_key))}</b> · ${'★'.repeat(x.rating)}${'☆'.repeat(5 - x.rating)}
      <p class="text-xs text-gray-600">${esc(x.author_name || 'Cliente')} · ${dt(x.created_at)}</p>${x.comment ? `<p>${esc(x.comment)}</p>` : ''}</div><button class="la-btn del" data-delreview="${x.id}">Apagar</button></div>`).join('') || '<div class="la-card">Nenhuma avaliação ainda.</div>';
  }

  document.addEventListener('click', async (e) => {
    const g = (a) => e.target.closest(`[${a}]`); let el;
    if ((el = g('data-tab'))) { tab = el.dataset.tab; show(); }
    else if ((el = g('data-confirm'))) {
      if (!confirm('Confirmar que o pagamento deste pedido foi recebido? Isso gera a entrada no financeiro.')) return;
      const r = await sb.rpc('admin_confirm_payment', { p_order_id: el.dataset.confirm }); r.error ? toast(r.error.message, true) : (toast('Pagamento confirmado.'), ordersTab());
    }
    else if (g('data-newcoupon')) newCoupon();
    else if ((el = g('data-togglecoupon'))) { const [c, a] = el.dataset.togglecoupon.split('|'); const r = await sb.from('coupons').update({ active: a !== 'true' }).eq('code', c); r.error ? toast(r.error.message, true) : couponsTab(); }
    else if ((el = g('data-delcoupon'))) { if (!confirm('Apagar o cupom ' + el.dataset.delcoupon + '?')) return; const r = await sb.from('coupons').delete().eq('code', el.dataset.delcoupon); r.error ? toast(r.error.message, true) : couponsTab(); }
    else if (g('data-savesettings')) saveSettings();
    else if ((el = g('data-delreview'))) { if (!confirm('Apagar esta avaliação?')) return; const r = await sb.from('reviews').delete().eq('id', el.dataset.delreview); r.error ? toast(r.error.message, true) : reviewsTab(); }
  });
  document.addEventListener('change', async (e) => {
    if (e.target.id === 'laFilter') { filter = e.target.value; return ordersTab(); }
    const id = e.target.dataset && e.target.dataset.status; if (!id) return;
    if (e.target.value === 'cancelado' && !confirm('Cancelar este pedido? O cashback usado volta para o cliente.')) return ordersTab();
    const r = await sb.from('orders').update({ status: e.target.value }).eq('id', id);
    r.error ? toast(r.error.message, true) : toast('Status atualizado.'); ordersTab();
  });
  document.addEventListener('DOMContentLoaded', () => {
    $('laLoginForm').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target, r = await sb.auth.signInWithPassword({ email: f.querySelector('[type=email]').value.trim(), password: f.querySelector('[type=password]').value });
      r.error ? toast('E-mail ou senha incorretos.', true) : boot();
    });
    $('laLogout').addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });
    boot();
  });
})();

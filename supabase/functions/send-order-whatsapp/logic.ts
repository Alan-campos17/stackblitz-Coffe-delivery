// Lógica do gateway (Mercado Pago). Recebe dependências por parâmetro para poder ser testada sem rede.
export const MP = 'https://api.mercadopago.com';
export type Deps = { sb: any; fetch: typeof fetch; env: (k: string) => string | undefined };
const origin = (s?: string) => { try { return new URL(s!).origin; } catch { return '*'; } };
export const corsFor = (d: Deps) => ({ 'Access-Control-Allow-Origin': origin(d.env('SITE_URL')), 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' });
const json = (d: Deps, body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsFor(d), 'Content-Type': 'application/json' } });
const ALL_TYPES = ['credit_card', 'debit_card', 'ticket', 'bank_transfer', 'atm', 'prepaid_card', 'account_money'];
const ALLOWED: Record<string, string> = { credito: 'credit_card', debito: 'debit_card', boleto: 'ticket' };
export const excludedTypes = (method: string) => ALL_TYPES.filter((t) => t !== ALLOWED[method]).map((id) => ({ id }));
export function brtIso(date: Date) { // MP aceita offset explícito; Brasília = UTC-3
  return new Date(date.getTime() - 3 * 3600e3).toISOString().replace('Z', '-03:00');
}
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export async function verifySignature(xSig: string | null, reqId: string | null, dataId: string | null, secret: string) {
  if (!xSig) return false;
  const p: Record<string, string> = {};
  for (const part of xSig.split(',')) { const i = part.indexOf('='); if (i > 0) p[part.slice(0, i).trim()] = part.slice(i + 1).trim(); }
  if (!p.ts || !p.v1) return false;
  const manifest = (dataId ? `id:${dataId.toLowerCase()};` : '') + (reqId ? `request-id:${reqId};` : '') + `ts:${p.ts};`;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mine = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(manifest)));
  if (mine.length !== p.v1.length) return false;
  let diff = 0; for (let i = 0; i < mine.length; i++) diff |= mine.charCodeAt(i) ^ p.v1.charCodeAt(i);
  return diff === 0;
}

export async function createPayment(req: Request, d: Deps) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsFor(d) });
  if (req.method !== 'POST') return json(d, { error: 'Método não permitido' }, 405);
  const token = d.env('MP_ACCESS_TOKEN');
  if (!token) return json(d, { error: 'Gateway não configurado no servidor.' }, 503);
  try {
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer /i, '');
    const { data: u, error: ue } = await d.sb.auth.getUser(jwt);
    if (ue || !u?.user) return json(d, { error: 'Faça login para pagar.' }, 401);
    const { order_id, method } = await req.json();
    if (!['pix', 'credito', 'debito', 'boleto'].includes(method)) return json(d, { error: 'Forma de pagamento inválida.' }, 400);
    const { data: o } = await d.sb.from('orders').select('id,status,total_amount,created_by').eq('id', order_id).maybeSingle();
    if (!o || o.created_by !== u.user.id) return json(d, { error: 'Pedido não encontrado.' }, 404);
    if (o.status === 'cancelado') return json(d, { error: 'Este pedido foi cancelado.' }, 409);
    const { data: pay } = await d.sb.from('order_payments').select('*').eq('order_id', o.id).maybeSingle();
    if (pay?.status === 'approved') return json(d, { kind: 'paid' });
    const total = Number(o.total_amount);  // sempre o total do banco, nunca do navegador
    if (total <= 0) { await d.sb.rpc('apply_payment_result', { p_order_id: o.id, p_status: 'approved', p_detail: 'free_order', p_provider_id: null, p_amount: 0 }); return json(d, { kind: 'paid' }); }
    if (method === 'pix' && pay?.pix_qr_code && pay.status === 'pending' && pay.pix_expires_at && new Date(pay.pix_expires_at) > new Date())
      return json(d, { kind: 'pix', qr_code: pay.pix_qr_code, qr_base64: pay.pix_qr_base64, expires_at: pay.pix_expires_at });
    const site = d.env('SITE_URL') ?? '', hook = `${d.env('SUPABASE_URL')}/functions/v1/payment-webhook`, title = `Pedido Coffee Delivery ${o.id.slice(0, 8)}`;
    const call = async (path: string, body: unknown) => {
      const r = await d.fetch(MP + path, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'X-Idempotency-Key': crypto.randomUUID() }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({})); if (!r.ok) console.error('MP erro', path, r.status, JSON.stringify(j)); return { ok: r.ok, j };
    };
    await d.sb.from('orders').update({ payment_method: method }).eq('id', o.id);
    const base = { order_id: o.id, provider: 'mercadopago', status: 'pending', status_detail: null, updated_at: new Date().toISOString() };
    if (method === 'pix') {
      const exp = new Date(Date.now() + 30 * 60e3);
      const { ok, j } = await call('/v1/payments', { transaction_amount: total, description: title, payment_method_id: 'pix', payer: { email: u.user.email }, external_reference: o.id, notification_url: hook, date_of_expiration: brtIso(exp) });
      const t = j?.point_of_interaction?.transaction_data;
      if (!ok || !t?.qr_code) return json(d, { error: 'Não foi possível gerar o Pix. Tente novamente.' }, 502);
      await d.sb.from('order_payments').upsert({ ...base, provider_payment_id: String(j.id), pix_qr_code: t.qr_code, pix_qr_base64: t.qr_code_base64, pix_expires_at: exp.toISOString(), checkout_url: t.ticket_url ?? null }, { onConflict: 'order_id' });
      return json(d, { kind: 'pix', qr_code: t.qr_code, qr_base64: t.qr_code_base64, expires_at: exp.toISOString() });
    }
    const back = (s: string) => `${site}${site.includes('?') ? '&' : '?'}pagamento=${s}&pedido=${o.id}`;
    const { ok, j } = await call('/checkout/preferences', {
      items: [{ id: o.id, title, quantity: 1, unit_price: total, currency_id: 'BRL' }], payer: { email: u.user.email }, external_reference: o.id,
      notification_url: hook, back_urls: { success: back('sucesso'), pending: back('pendente'), failure: back('erro') }, auto_return: 'approved',
      statement_descriptor: 'COFFEE DELIVERY', payment_methods: { excluded_payment_types: excludedTypes(method) } });
    if (!ok || !j?.init_point) return json(d, { error: 'Não foi possível iniciar o pagamento. Tente novamente.' }, 502);
    await d.sb.from('order_payments').upsert({ ...base, pix_qr_code: null, pix_qr_base64: null, pix_expires_at: null, checkout_url: j.init_point }, { onConflict: 'order_id' });
    return json(d, { kind: 'redirect', url: j.init_point });
  } catch (e) { console.error(e); return json(d, { error: 'Erro inesperado ao iniciar o pagamento.' }, 500); }
}

export async function paymentWebhook(req: Request, d: Deps) {
  const secret = d.env('MP_WEBHOOK_SECRET'), token = d.env('MP_ACCESS_TOKEN'), url = new URL(req.url);
  if (!secret || !token) return new Response('not configured', { status: 503 });
  const body = await req.json().catch(() => ({}));
  const dataId = url.searchParams.get('data.id') ?? (body?.data?.id != null ? String(body.data.id) : null);
  if (!(await verifySignature(req.headers.get('x-signature'), req.headers.get('x-request-id'), dataId, secret))) return new Response('invalid signature', { status: 401 });
  const type = url.searchParams.get('type') ?? url.searchParams.get('topic') ?? body?.type;
  if (type !== 'payment' || !dataId) return new Response('ignored', { status: 200 });
  const r = await d.fetch(`${MP}/v1/payments/${encodeURIComponent(dataId)}`, { headers: { Authorization: `Bearer ${token}` } });  // não confia no corpo: consulta o status real
  if (r.status === 404) return new Response('unknown payment', { status: 200 });
  if (!r.ok) return new Response('gateway error', { status: 500 });  // MP tenta de novo
  const p = await r.json();
  if (!/^[0-9a-f-]{36}$/i.test(p.external_reference ?? '')) return new Response('not ours', { status: 200 });
  const { data, error } = await d.sb.rpc('apply_payment_result', { p_order_id: p.external_reference, p_status: p.status, p_detail: p.status_detail ?? null, p_provider_id: String(p.id), p_amount: Number(p.transaction_amount) });
  if (error) { console.error(error); return new Response('db error', { status: 500 }); }
  return new Response(String(data), { status: 200 });
}

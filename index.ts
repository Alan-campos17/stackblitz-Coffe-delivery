// Deploy com: supabase functions deploy payment-webhook --no-verify-jwt  (o Mercado Pago não envia JWT; a autenticidade vem da assinatura x-signature)
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';
import { paymentWebhook } from '../_shared/logic.ts';
const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
Deno.serve((req) => paymentWebhook(req, { sb, fetch, env: (k) => Deno.env.get(k) }));

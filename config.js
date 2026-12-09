// CONFIGURAÇÃO DA LOJA — edite aqui. Nada abaixo é dado comercial real.
window.CAFE_CONFIG = {
  supabaseUrl: 'https://mvhyvabeoiryapzrlrmr.supabase.co',               // https://SEU-PROJETO.supabase.co  (vazio = modo demonstrativo)
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im12aHl2YWJlb2lyeWFwenJscm1yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5MjI2NTksImV4cCI6MjA5NTQ5ODY1OX0.kzuly3vjzzWo6z8GlzBzRRMJzBkGBauUiPJ03TRR_tw',           // chave anon/public do projeto (nunca a service_role!)
  whatsappNumber: '',            // Ex.: '5543999999999' (DDI+DDD+número). Vazio = botão avisa que não está configurado.
  deliveryFee: 5,                // mantém a taxa de R$ 5,00 que já existia
  gift: { enabled: true, text: 'Você recebe um mimo surpresa junto com o pedido, sem custo!' },
  // Cupons DEMONSTRATIVOS (validação só no navegador). Em produção, validar no Supabase (Etapa 2).
  coupons: { DEMO10: { type: 'percent', value: 10, label: '10% de desconto (demonstração)' } },
  // Mude para true SOMENTE depois de publicar as Edge Functions e configurar o Mercado Pago (veja LEIA-ME-ETAPA3.md)
  payments: { gatewayConfigured: false },
  social: { instagram: '', facebook: '', twitter: '' } // URLs; vazio = ícone oculto
};

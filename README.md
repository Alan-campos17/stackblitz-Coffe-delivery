# stackblitz-Coffe-delivery
# Café Delivery

Plataforma web para uma cafeteria com pedidos online. O cliente vê o menu por categorias, personaliza a bebida e monta o carrinho. O projeto também inclui o código de um painel administrativo (pedidos, estoque e financeiro) e de autenticação com Supabase, que ainda estão em implementação.

**Demo:** https://coffedelivery-steel.vercel.app/

## Funcionalidades

- Página inicial com menu de cafés e seções Sobre e Contato
- Filtro por categoria: cafés quentes, cafés gelados, cappuccinos, lattes, expressos e chocolates e especiais
- Personalização da bebida
- Carrinho de compras
- Botão de atendimento por WhatsApp
- Tema claro e escuro, com a preferência salva no navegador

## Tecnologias

- HTML, CSS e JavaScript
- Supabase: autenticação, banco de dados PostgreSQL com Row Level Security e Edge Functions (TypeScript)
- Vercel (deploy)
- StackBlitz (desenvolvimento)

## Estrutura do projeto

```
index.html, script.js, catalog.js, shop.js, cups.js   # loja (cliente)
account.js                                            # conta do usuário
admin.html / admin.js                                 # dashboard
pedidos.html / pedidos.js                             # gestão de pedidos
estoque.html / estoque.js                             # estoque
financeiro.html / financeiro.js                       # fluxo de caixa
loja-admin.html / loja-admin.js                       # administração da loja
admin-guard.js                                        # proteção das páginas admin
config.js                                             # configuração do Supabase
styles.css                                            # estilos (claro e escuro)
supabase/                                             # migrações e Edge Functions
SISTEMA_FINANCEIRO.md                                 # documentação do sistema financeiro
```

## Como rodar

1. Clone o repositório e instale as dependências:

   ```bash
   git clone https://github.com/Alan-campos17/stackblitz-Coffe-delivery.git
   cd stackblitz-Coffe-delivery
   npm install
   ```

2. Inicie o servidor local:

   ```bash
   npm start
   ```

   O projeto abre em `http://localhost:8080` (servidor `servor` com recarga automática). Também dá para abrir direto no [StackBlitz](https://stackblitz.com/~/github.com/Alan-campos17/stackblitz-Coffe-delivery).

## Próximos passos

Estas partes já têm código no repositório, mas dependem da configuração do Supabase em `config.js` e ainda não estão funcionando:

- [ ] Cadastro, login e área da conta
- [ ] Painel administrativo: dashboard, pedidos, estoque e financeiro
- [ ] Papéis de usuário (admin, funcionário e entregador) com Row Level Security
- [ ] Notificação de pedidos por WhatsApp via Edge Function

Planejado:

- [ ] Gateway de pagamento (Pix, crédito, débito e boleto)
- [ ] Integração com a API oficial do WhatsApp Business
- [ ] Cupons e cashback
- [ ] Relatórios automáticos por e-mail

### Configurando o Supabase

1. Crie um projeto no [Supabase](https://supabase.com) e aplique as migrações da pasta `supabase/`.
2. Preencha a URL e a chave **anônima** do projeto em `config.js`. Nunca use a chave `service_role` no front-end.
3. Publique a Edge Function `supabase/functions/send-order-whatsapp`.

## Autor

Alan Campos Macena
[LinkedIn](https://www.linkedin.com/in/alan-campos-macena-48020830b/) | [GitHub](https://github.com/Alan-campos17)


[Edit in StackBlitz next generation editor ⚡️](https://stackblitz.com/~/github.com/Alan-campos17/stackblitz-Coffe-delivery)

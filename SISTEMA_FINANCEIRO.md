# Café Delivery - Sistema Financeiro Completo

Um sistema robusto de gerenciamento para café delivery com dashboard, controle financeiro, gestão de pedidos e estoque.

## Funcionalidades Implementadas

### 1. Dashboard Principal (`admin.html`)
- **Métricas do Dia:**
  - Total vendido
  - Lucro do dia
  - Quantidade de pedidos
  - Ticket médio
  
- **Gráficos:**
  - Vendas por hora
  - Produtos mais vendidos
  - Lucro semanal
  - Métodos de pagamento
  
- **Ações Rápidas:**
  - Novo pedido
  - Atualizar estoque
  - Registrar saída
  - Exportar relatório

### 2. Fluxo de Caixa (`financeiro.html`)
- **Resumo Financeiro:**
  - Saldo atual
  - Total de entradas
  - Total de saídas
  - Lucro líquido
  
- **Gerenciamento de Transações:**
  - Registrar entradas (vendas, PIX, cartão, dinheiro)
  - Registrar saídas (ingredientes, embalagens, funcionários, delivery, marketing)
  - Filtrar por período
  - Histórico completo
  
- **Gráficos Financeiros:**
  - Fluxo de caixa semanal
  - Categorias de saída
  - Métodos de recebimento

### 3. Gestão de Pedidos (`pedidos.html`)
- **Status de Pedido:**
  - Novo pedido
  - Preparando
  - Saiu para entrega
  - Entregue
  - Cancelado
  
- **Operações:**
  - Criar novo pedido
  - Atualizar status
  - Visualizar detalhes
  - Enviar notificação WhatsApp
  - Deletar pedido
  
- **Visualizações:**
  - Cards com informações rápidas
  - Tabela com detalhes completos
  - Filtro por status e data
  
- **Integração WhatsApp:**
  - Mensagens automáticas ao criar pedido
  - Notificações de status
  - Formato profissional com emojis

### 4. Gestão de Estoque (`estoque.html`)
- **Controle de Itens:**
  - Café
  - Leite
  - Embalagens
  - Doces e acessórios
  
- **Funcionalidades:**
  - Adicionar novos itens
  - Atualizar quantidade
  - Registrar movimentações
  - Defini limite mínimo
  
- **Alertas:**
  - Alerta visual para estoque baixo
  - Notificações de reposição necessária
  
- **Histórico:**
  - Rastreamento de todas as movimentações
  - Motivo de cada saída/entrada
  - Data e hora das alterações

### 5. Sistema de Usuários
- **Roles/Papéis:**
  - Admin (acesso total)
  - Funcionário (acesso operacional)
  - Entregador (acesso limitado a pedidos)
  
- **Permissões:**
  - Visualizar pedidos
  - Registrar transações
  - Gerenciar estoque
  - Editar produtos
  - Gerar relatórios

## Banco de Dados

### Tabelas Criadas

#### `user_roles`
- Gerencia papéis de usuários
- RLS ativado para segurança

#### `products`
- Catálogo de produtos
- Preços e custos
- Categorias

#### `stock_items`
- Inventário de ingredientes
- Quantidade e limites mínimos
- Custos

#### `stock_history`
- Rastreamento de movimentações
- Data, quantidade e motivo

#### `orders`
- Registro de pedidos
- Status, cliente, pagamento
- Endereço de entrega

#### `order_items`
- Itens dentro de cada pedido
- Quantidade e preço no momento

#### `order_payments`
- Informações de pagamento
- Status de transação

#### `financial_transactions`
- Entradas e saídas financeiras
- Categorização
- Descrição

#### `daily_summary`
- Resumo diário em cache
- Otimiza queries de dashboard

#### `weekly_summary`
- Resumo semanal em cache
- Análise de tendências

## Tema Dark/Light Mode

Todos os arquivos suportam alternância entre tema claro e escuro:
- Clique no ícone da lua/sol no header
- Preferência salva no localStorage
- Cores adaptadas para melhor legibilidade

## Configuração Inicial

### 1. Conectar Supabase
```javascript
const SUPABASE_URL = 'seu_url_aqui';
const SUPABASE_KEY = 'sua_chave_anon_aqui';
localStorage.setItem('SUPABASE_URL', SUPABASE_URL);
localStorage.setItem('SUPABASE_KEY', SUPABASE_KEY);
```

### 2. Executar Migrações
As migrações já foram aplicadas:
- `001_create_users_and_roles`
- `002_create_products_and_stock`
- `003_create_orders_system`
- `004_create_financial_system`

### 3. Ativar Edge Function
Envie o arquivo `supabase/functions/send-order-whatsapp/index.ts` para produção.

## Fluxo de Pedido

```
1. Novo Pedido é criado em pedidos.html
   ↓
2. Sistema calcula total e valida dados
   ↓
3. Edge Function envia notificação WhatsApp
   ↓
4. Transação financeira é registrada automaticamente
   ↓
5. Estoque é atualizado (opcional)
   ↓
6. Status pode ser alterado (novo → preparando → entrega → entregue)
```

## Estrutura de Arquivos

```
/project
├── admin.html                 # Dashboard principal
├── admin.js                   # Lógica do dashboard
├── pedidos.html              # Gestão de pedidos
├── pedidos.js                # Lógica de pedidos
├── financeiro.html           # Fluxo de caixa
├── financeiro.js             # Lógica financeira
├── estoque.html              # Gerenciamento de estoque
├── estoque.js                # Lógica de estoque
├── styles.css                # Estilos globais (dark/light mode)
├── supabase/functions/
│   └── send-order-whatsapp/
│       └── index.ts          # Edge function WhatsApp
└── SISTEMA_FINANCEIRO.md     # Esta documentação
```

## Segurança

### Row Level Security (RLS)
Todos os dados são protegidos por RLS:
- Usuários veem apenas seus dados
- Admin vê todos os dados
- Funcionários veem dados operacionais
- Entregadores veem apenas seus pedidos

### Autenticação
- Integrado com Supabase Auth
- Email/senha configurado
- Tokens JWT automáticos

## Personalização

### Adicionar Novo Produto
1. Vá para `admin.html` → Produtos
2. Clique "Novo Produto"
3. Preecha nome, categoria, preço e custo
4. Salvar

### Adicionar Item de Estoque
1. Vá para `estoque.html`
2. Clique "Adicionar Item"
3. Preencha dados (nome, unidade, quantidade)
4. Definir limite mínimo
5. Salvar

### Criar Novo Usuário
1. Vá para `admin.html` → Usuários
2. Clique "Novo Usuário"
3. Selecione papel (admin, funcionário, entregador)
4. Sistema enviará convite por email

## Integrações Futuras

- [ ] Integração real com WhatsApp Business API (Twilio/Meta)
- [ ] Sistema de backup automático
- [ ] Notificações push
- [ ] Mobile app
- [ ] IA para previsão de vendas
- [ ] Integração com gateway de pagamento (Stripe/PagSeguro)
- [ ] Relatórios automáticos por email

## Dicas de Uso

1. **Dashboard:** Acesse diariamente para monitorar métricas
2. **Pedidos:** Use filtros para encontrar rapidamente um pedido
3. **Financeiro:** Registre TODAS as transações para relatórios precisos
4. **Estoque:** Configure alertas de mínimo para evitar rupturas
5. **Gráficos:** Use para identificar padrões e horários de pico

## Suporte

Para problemas:
1. Verifique se está usando a URL e chave corretas do Supabase
2. Limpe cache do navegador (Ctrl+Shift+Del)
3. Verifique conexão com internet
4. Reporte erros no console (F12)

---

**Versão:** 1.0.0  
**Última atualização:** 2026-05-28  
**Status:** Pronto para produção

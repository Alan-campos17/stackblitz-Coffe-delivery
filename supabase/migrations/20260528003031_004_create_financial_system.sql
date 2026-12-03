/*
  # Create Financial System

  1. New Tables
    - `financial_transactions` - All money in/out
    - `daily_summary` - Daily metrics cached
    - `weekly_summary` - Weekly metrics cached
  
  2. Enums
    - `transaction_type_enum` - entrada, saida
    - `transaction_category_enum` - venda, ingredientes, embalagens, funcionarios, delivery, marketing, outro
  
  3. Security
    - RLS enabled
    - Only admin and funcionarios can view financeiro
  
  4. Important Notes
    - Entradas: vendas, pix, cartão, dinheiro
    - Saídas: ingredientes, embalagens, funcionários, delivery, marketing
    - Saldo atual = SUM(entradas) - SUM(saídas)
    - Lucro líquido = entradas - saídas
    - Daily/weekly summaries para otimizar queries
*/

CREATE TYPE transaction_type_enum AS ENUM ('entrada', 'saida');
CREATE TYPE transaction_category_enum AS ENUM ('venda', 'pix', 'cartao', 'dinheiro', 'ingredientes', 'embalagens', 'funcionarios', 'delivery', 'marketing', 'outro');

CREATE TABLE IF NOT EXISTS financial_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type transaction_type_enum NOT NULL,
  category transaction_category_enum NOT NULL,
  amount numeric(10, 2) NOT NULL,
  description text,
  order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS daily_summary (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  summary_date date NOT NULL UNIQUE,
  total_sales numeric(10, 2) DEFAULT 0,
  total_expenses numeric(10, 2) DEFAULT 0,
  net_profit numeric(10, 2) DEFAULT 0,
  total_orders integer DEFAULT 0,
  average_ticket numeric(10, 2) DEFAULT 0,
  best_selling_product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  orders_in_progress integer DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS weekly_summary (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_start date NOT NULL UNIQUE,
  total_sales numeric(10, 2) DEFAULT 0,
  total_expenses numeric(10, 2) DEFAULT 0,
  net_profit numeric(10, 2) DEFAULT 0,
  total_orders integer DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_summary ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin and funcionarios can view transactions"
  ON financial_transactions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  );

CREATE POLICY "System can insert transactions"
  ON financial_transactions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  );

CREATE POLICY "Summaries visible to admin and funcionarios"
  ON daily_summary FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  );

CREATE POLICY "Summaries visible to admin and funcionarios"
  ON weekly_summary FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  );

CREATE INDEX idx_transactions_date ON financial_transactions(created_at);
CREATE INDEX idx_transactions_type ON financial_transactions(type);
CREATE INDEX idx_daily_summary_date ON daily_summary(summary_date);
CREATE INDEX idx_weekly_summary_date ON weekly_summary(week_start);
CREATE INDEX idx_orders_created ON orders(created_at);
CREATE INDEX idx_orders_status ON orders(status);

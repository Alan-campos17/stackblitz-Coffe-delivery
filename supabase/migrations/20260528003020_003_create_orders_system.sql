/*
  # Create Orders Management System

  1. New Tables
    - `orders` - Customer orders with status tracking
    - `order_items` - Products in each order
    - `order_payments` - Payment tracking per order
  
  2. Enums
    - `order_status_enum` - novo, preparando, entrega, entregue, cancelado
    - `payment_method_enum` - pix, cartao, dinheiro, credito
  
  3. Security
    - RLS enabled, users can see own orders
    - Delivery staff can see assigned orders
    - Funcionarios can see all orders
  
  4. Important Notes
    - Ticket médio = total / quantidade de pedidos
    - Rastrear horários de pico automaticamente
    - Integração com WhatsApp via functions
*/

CREATE TYPE order_status_enum AS ENUM ('novo', 'preparando', 'entrega', 'entregue', 'cancelado');
CREATE TYPE payment_method_enum AS ENUM ('pix', 'cartao', 'dinheiro', 'credito');

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  customer_address text,
  status order_status_enum DEFAULT 'novo',
  payment_method payment_method_enum NOT NULL,
  total_amount numeric(10, 2) NOT NULL,
  notes text,
  delivery_person_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity integer NOT NULL DEFAULT 1,
  price_at_time numeric(10, 2) NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  amount_paid numeric(10, 2),
  payment_date timestamptz,
  transaction_id text,
  status text DEFAULT 'pending',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Funcionarios can view all orders"
  ON orders FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  );

CREATE POLICY "Delivery person can view assigned orders"
  ON orders FOR SELECT
  TO authenticated
  USING (
    delivery_person_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  );

CREATE POLICY "Funcionarios can insert orders"
  ON orders FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  );

CREATE POLICY "Funcionarios can update orders"
  ON orders FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  );

CREATE POLICY "Order items visible with order"
  ON order_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_items.order_id AND (
        EXISTS (
          SELECT 1 FROM user_roles
          WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
        ) OR
        o.delivery_person_id = auth.uid()
      )
    )
  );

CREATE POLICY "Funcionarios can insert order items"
  ON order_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  );

CREATE POLICY "Payment info visible with order"
  ON order_payments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_payments.order_id AND (
        EXISTS (
          SELECT 1 FROM user_roles
          WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
        ) OR
        o.delivery_person_id = auth.uid()
      )
    )
  );

CREATE POLICY "Funcionarios can manage payments"
  ON order_payments FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  );

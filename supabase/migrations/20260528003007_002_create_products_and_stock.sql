/*
  # Create Products and Stock Management

  1. New Tables
    - `products` - Coffee menu items with pricing
    - `stock_items` - Raw materials (cafe, leite, embalagens, doces)
    - `stock_history` - Track stock movements
  
  2. Enums
    - `product_category_enum` - cafe, bebida, doce, embalagem
    - `stock_unit_enum` - kg, litro, unidade, pacote
  
  3. Security
    - RLS enabled on all tables
    - Funcionarios can view products
    - Admin can manage inventory
  
  4. Important Notes
    - Estoque baixo = quantity <= min_quantity
    - Alertas automáticos para reposição
*/

CREATE TYPE product_category_enum AS ENUM ('cafe', 'bebida', 'doce', 'embalagem');
CREATE TYPE stock_unit_enum AS ENUM ('kg', 'litro', 'unidade', 'pacote');

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  category product_category_enum NOT NULL,
  price numeric(10, 2) NOT NULL,
  cost numeric(10, 2) NOT NULL,
  image_url text,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stock_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  unit stock_unit_enum NOT NULL,
  quantity numeric(10, 2) NOT NULL DEFAULT 0,
  min_quantity numeric(10, 2) NOT NULL DEFAULT 10,
  cost_per_unit numeric(10, 2) NOT NULL,
  supplier text,
  last_purchase_date timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stock_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_item_id uuid NOT NULL REFERENCES stock_items(id) ON DELETE CASCADE,
  quantity_change numeric(10, 2) NOT NULL,
  reason text NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active products"
  ON products FOR SELECT
  USING (active = true OR 
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  );

CREATE POLICY "Admin can manage products"
  ON products FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Funcionarios can view stock"
  ON stock_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  );

CREATE POLICY "Admin can manage stock"
  ON stock_items FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Funcionarios can view stock history"
  ON stock_history FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  );

CREATE POLICY "Funcionarios can insert stock history"
  ON stock_history FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role IN ('admin', 'funcionario')
    )
  );

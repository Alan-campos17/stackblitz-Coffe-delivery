/*
  # Create Users and Roles System

  1. New Tables
    - `user_roles` - Define roles: admin, funcionario, entregador
    - Users use Supabase auth, linked to roles
  
  2. New Enum
    - `user_role_enum` - admin, funcionario, entregador
  
  3. Security
    - Enable RLS on all tables
    - Users can only see their own data
    - Admin can see everything
*/

CREATE TYPE user_role_enum AS ENUM ('admin', 'funcionario', 'entregador');

CREATE TABLE IF NOT EXISTS user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role_enum NOT NULL DEFAULT 'funcionario',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own role"
  ON user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR 
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admin can manage roles"
  ON user_roles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

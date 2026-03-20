/*
  # Add Admin Roles and Permissions

  ## Overview
  Adds admin functionality to manage question sets and questions.

  ## Changes
  
  ### New Table: admin_users
  - `user_id` (uuid, foreign key to auth.users) - Admin user reference
  - `created_at` (timestamptz) - When admin was created
  - `created_by` (uuid) - Who created this admin

  ## Security
  - Enable RLS on admin_users table
  - Only admins can view admin list
  - Only existing admins can create new admins
  
  ## Notes
  - First admin must be created manually via SQL
  - Use: INSERT INTO admin_users (user_id) VALUES ('user-id-here');
*/

-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Only admins can view admin list
CREATE POLICY "Admins can view admin list"
  ON admin_users
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- Only admins can create new admins
CREATE POLICY "Admins can create new admins"
  ON admin_users
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- Create helper function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin(user_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.user_id = $1
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update RLS policies for questions table to allow admin access
DROP POLICY IF EXISTS "Admins can manage all questions" ON questions;
CREATE POLICY "Admins can manage all questions"
  ON questions
  FOR ALL
  TO authenticated
  USING (is_admin(auth.uid()))
  WITH CHECK (is_admin(auth.uid()));

-- Update RLS policies for question_sets table to allow admin access
DROP POLICY IF EXISTS "Admins can manage all question sets" ON question_sets;
CREATE POLICY "Admins can manage all question sets"
  ON question_sets
  FOR ALL
  TO authenticated
  USING (is_admin(auth.uid()))
  WITH CHECK (is_admin(auth.uid()));
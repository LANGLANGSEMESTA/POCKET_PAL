/*
  # Fix Subscription Packages Admin Visibility

  1. Changes
    - Add policy for admins to view ALL packages (active and inactive)
    - Keep existing policy for regular users to view only active packages

  2. Security
    - Admins can see all packages
    - Regular authenticated users can only see active packages
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Anyone can view active packages" ON subscription_packages;
DROP POLICY IF EXISTS "Admins can manage packages" ON subscription_packages;

-- Policy for regular users to view only active packages
CREATE POLICY "Users can view active packages"
  ON subscription_packages FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Policy for admins to view ALL packages and manage them
CREATE POLICY "Admins have full access to packages"
  ON subscription_packages FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users 
      WHERE admin_users.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users 
      WHERE admin_users.user_id = auth.uid()
    )
  );

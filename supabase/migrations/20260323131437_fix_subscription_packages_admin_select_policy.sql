/*
  # Fix Subscription Packages Admin Read Access

  1. Changes
    - Drop the restrictive admin SELECT policy
    - Create a new policy that allows admins to SELECT all packages
  
  2. Security
    - Only users in admin_users table can view packages in admin panel
    - Regular users still can't access this data without proper policies
*/

-- Drop existing restrictive policy if it exists
DROP POLICY IF EXISTS "Admins can manage subscription packages" ON subscription_packages;

-- Create separate policies for different operations
CREATE POLICY "Admins can view all subscription packages"
  ON subscription_packages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can insert subscription packages"
  ON subscription_packages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can update subscription packages"
  ON subscription_packages
  FOR UPDATE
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

CREATE POLICY "Admins can delete subscription packages"
  ON subscription_packages
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

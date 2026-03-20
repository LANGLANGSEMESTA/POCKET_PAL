/*
  # Fix Admin Users RLS Policy

  1. Changes
    - Drop existing restrictive SELECT policy on admin_users table
    - Create new policy allowing all authenticated users to check their own admin status
    - This fixes the circular dependency issue where users couldn't check if they're admin
  
  2. Security
    - Users can only check if THEY are admin (using auth.uid())
    - Cannot see other users' admin status
    - Maintains security while fixing the functionality
*/

-- Drop existing restrictive policy
DROP POLICY IF EXISTS "Admins can view admin list" ON admin_users;

-- Create new policy allowing users to check their own admin status
CREATE POLICY "Users can check own admin status"
  ON admin_users
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

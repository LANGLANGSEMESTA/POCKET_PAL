/*
  # Fix infinite recursion in admin_users RLS policy

  1. Problem
    - The current RLS policy on admin_users causes infinite recursion
    - Policy '42P17' error prevents admin checks from working
  
  2. Solution
    - Drop existing problematic policies
    - Create a simple, non-recursive policy that checks if the user_id matches auth.uid()
    - Users can only read their own admin status
    - Only service role can write to this table

  3. Security
    - Users can SELECT only their own admin_users record
    - All write operations require service role (no public INSERT/UPDATE/DELETE)
*/

-- Drop all existing policies on admin_users to start fresh
DROP POLICY IF EXISTS "Users can read own admin status" ON admin_users;
DROP POLICY IF EXISTS "Admin users can manage admin status" ON admin_users;
DROP POLICY IF EXISTS "Users can view own admin status" ON admin_users;
DROP POLICY IF EXISTS "Service role can manage admin users" ON admin_users;

-- Create a simple, non-recursive policy for reading own admin status
CREATE POLICY "Users can read own admin status"
  ON admin_users
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Service role (backend) can do everything - no RLS restriction needed
-- This allows admin operations to be performed via service role only

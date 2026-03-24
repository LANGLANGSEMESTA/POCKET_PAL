/*
  # Fix Admin Users Infinite Recursion - Final Fix

  1. Problem
    - The admin_users table has RLS policies that cause infinite recursion
    - When checking if a user is admin, it queries admin_users which triggers the policy again
  
  2. Solution
    - Drop ALL existing policies on admin_users
    - Create simple, non-recursive policies:
      - SELECT: Allow authenticated users to check if they are admin (using direct user_id comparison)
      - INSERT/UPDATE/DELETE: Only allow existing admins (using a function that bypasses RLS)
  
  3. Security
    - Users can only see their own admin status
    - Only existing admins can modify admin_users table
*/

-- Drop ALL existing policies
DROP POLICY IF EXISTS "Admins can create new admins" ON admin_users;
DROP POLICY IF EXISTS "Admins can remove admins" ON admin_users;
DROP POLICY IF EXISTS "Admins can view all admins" ON admin_users;
DROP POLICY IF EXISTS "Users can check own admin status" ON admin_users;
DROP POLICY IF EXISTS "Users can read own admin status" ON admin_users;

-- Create a function to check if current user is admin (bypasses RLS with SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.is_user_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM admin_users
    WHERE user_id = auth.uid()
  );
$$;

-- Simple SELECT policy: any authenticated user can check their own admin status
CREATE POLICY "Users can view own admin status"
  ON admin_users
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- INSERT policy: only existing admins can add new admins
CREATE POLICY "Only admins can insert"
  ON admin_users
  FOR INSERT
  TO authenticated
  WITH CHECK (is_user_admin());

-- UPDATE policy: only existing admins can update
CREATE POLICY "Only admins can update"
  ON admin_users
  FOR UPDATE
  TO authenticated
  USING (is_user_admin())
  WITH CHECK (is_user_admin());

-- DELETE policy: only existing admins can delete
CREATE POLICY "Only admins can delete"
  ON admin_users
  FOR DELETE
  TO authenticated
  USING (is_user_admin());

/*
  # Add Admin Management Policies

  1. Changes
    - Allow admins to view all admin_users records
    - Allow admins to delete admin_users records (to revoke admin access)

  2. Security
    - Only authenticated admins can manage other admins
    - Maintains existing policies for self-check
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy WHERE polname = 'Admins can view all admins'
    AND polrelid = 'admin_users'::regclass
  ) THEN
    CREATE POLICY "Admins can view all admins"
      ON admin_users
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM admin_users WHERE user_id = auth.uid()
        )
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy WHERE polname = 'Admins can remove admins'
    AND polrelid = 'admin_users'::regclass
  ) THEN
    CREATE POLICY "Admins can remove admins"
      ON admin_users
      FOR DELETE
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM admin_users WHERE user_id = auth.uid()
        )
      );
  END IF;
END $$;

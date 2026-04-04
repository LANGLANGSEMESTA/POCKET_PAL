/*
  # Add Admin Activation Fields to User Subscriptions

  1. Changes to `user_subscriptions` table
    - Add `sessions_remaining` column (integer) for tracking remaining sessions
    - Add `activated_at` column (timestamptz) for when admin activated the subscription
    - Add `activated_by` column (uuid) for which admin activated it
    - Add `admin_notes` column (text) for optional admin notes

  2. Security
    - Update RLS policies to allow admins to manage activations
*/

-- Add missing columns to user_subscriptions if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_subscriptions' AND column_name = 'sessions_remaining'
  ) THEN
    ALTER TABLE user_subscriptions ADD COLUMN sessions_remaining integer DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_subscriptions' AND column_name = 'activated_at'
  ) THEN
    ALTER TABLE user_subscriptions ADD COLUMN activated_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_subscriptions' AND column_name = 'activated_by'
  ) THEN
    ALTER TABLE user_subscriptions ADD COLUMN activated_by uuid REFERENCES auth.users(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_subscriptions' AND column_name = 'admin_notes'
  ) THEN
    ALTER TABLE user_subscriptions ADD COLUMN admin_notes text;
  END IF;
END $$;

-- Create index on activated_by for performance
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_activated_by ON user_subscriptions(activated_by);

-- Add policy for admins to insert/update subscriptions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'user_subscriptions' 
    AND policyname = 'Admins can insert subscriptions'
  ) THEN
    CREATE POLICY "Admins can insert subscriptions"
      ON user_subscriptions FOR INSERT
      TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM admin_users
          WHERE admin_users.user_id = auth.uid()
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'user_subscriptions' 
    AND policyname = 'Admins can update subscriptions'
  ) THEN
    CREATE POLICY "Admins can update subscriptions"
      ON user_subscriptions FOR UPDATE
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
  END IF;
END $$;

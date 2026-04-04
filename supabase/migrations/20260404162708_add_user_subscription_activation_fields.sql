/*
  # Add Activation Tracking Fields to user_subscriptions

  1. Changes to `user_subscriptions` table
    - Add `sessions_remaining` column to track remaining sessions
    - Add `activated_at` column to track when subscription was activated
    - Add `activated_by` column to track which admin activated
    - Add `admin_notes` column for admin notes during activation
    
  2. Security
    - No RLS changes needed (existing policies apply)
*/

-- Add sessions_remaining if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_subscriptions' AND column_name = 'sessions_remaining'
  ) THEN
    ALTER TABLE user_subscriptions 
    ADD COLUMN sessions_remaining integer;
  END IF;
END $$;

-- Add activated_at if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_subscriptions' AND column_name = 'activated_at'
  ) THEN
    ALTER TABLE user_subscriptions 
    ADD COLUMN activated_at timestamptz;
  END IF;
END $$;

-- Add activated_by if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_subscriptions' AND column_name = 'activated_by'
  ) THEN
    ALTER TABLE user_subscriptions 
    ADD COLUMN activated_by uuid REFERENCES auth.users(id);
  END IF;
END $$;

-- Add admin_notes if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_subscriptions' AND column_name = 'admin_notes'
  ) THEN
    ALTER TABLE user_subscriptions 
    ADD COLUMN admin_notes text;
  END IF;
END $$;

-- Create index on activated_by for performance
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_activated_by 
ON user_subscriptions(activated_by);
/*
  # Add Missing User Profile Columns

  1. Changes
    - Add `avatar_status` column to track avatar moderation status
    - Add `preferred_language` column for user language preference
    - Set default values for existing users
    
  2. Security
    - Maintains existing RLS policies
*/

-- Add avatar_status column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'avatar_status'
  ) THEN
    ALTER TABLE user_profiles 
    ADD COLUMN avatar_status TEXT DEFAULT 'none' CHECK (avatar_status IN ('none', 'pending', 'approved', 'rejected'));
    
    -- Update existing users with avatars to approved status
    UPDATE user_profiles 
    SET avatar_status = 'approved' 
    WHERE avatar_url IS NOT NULL;
  END IF;
END $$;

-- Add preferred_language column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'preferred_language'
  ) THEN
    ALTER TABLE user_profiles 
    ADD COLUMN preferred_language TEXT DEFAULT 'en' CHECK (preferred_language IN ('en', 'id', 'zh'));
  END IF;
END $$;

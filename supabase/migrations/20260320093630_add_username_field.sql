/*
  # Add Username Field

  1. New Column Added to user_profiles
    - `username` (text, unique) - Unique username for the user
      - Must be lowercase
      - Only alphanumeric and underscores allowed
      - Length between 3-20 characters
      - Unique constraint to prevent duplicates
      - Indexed for fast lookups

  2. Notes
    - Username is optional initially but can be made required later
    - Case-insensitive uniqueness (stored as lowercase)
    - No RLS changes needed (existing policies cover new column)
*/

-- Add username column with constraints
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'username'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN username text;
    
    -- Add constraint for username format (lowercase, alphanumeric + underscore, 3-20 chars)
    ALTER TABLE user_profiles ADD CONSTRAINT username_format 
      CHECK (username ~ '^[a-z0-9_]{3,20}$');
    
    -- Add unique constraint for username
    ALTER TABLE user_profiles ADD CONSTRAINT username_unique UNIQUE (username);
    
    -- Create index for fast username lookups
    CREATE INDEX IF NOT EXISTS idx_user_profiles_username ON user_profiles(username);
  END IF;
END $$;

-- Add comment to document the column
COMMENT ON COLUMN user_profiles.username IS 'Unique username (3-20 chars, lowercase alphanumeric + underscore only)';

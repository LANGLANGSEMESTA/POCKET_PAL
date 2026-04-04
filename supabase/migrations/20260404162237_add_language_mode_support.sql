/*
  # Add Language Mode Support to Subscription System

  1. Changes to `subscription_packages` table
    - Add `language_mode` column (CN, EN, COMBO)
    - Add `tier` column (starter, serius, full_prep, lifetime)
    - Add `sessions_per_subject` column for display
    
  2. Changes to `user_subscriptions` table
    - Add `language_mode` column to track user's selected language mode
    
  3. Security
    - No RLS changes needed (existing policies apply)
    
  4. Important Notes
    - CN = Mandarin (trilingual: Chinese + Pinyin + English)
    - EN = English only
    - COMBO = Both CN and EN access (5% discount)
    - Tier helps identify package level for UI highlighting
*/

-- Add language_mode and tier columns to subscription_packages
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscription_packages' AND column_name = 'language_mode'
  ) THEN
    ALTER TABLE subscription_packages 
    ADD COLUMN language_mode text NOT NULL DEFAULT 'CN'
    CHECK (language_mode IN ('CN', 'EN', 'COMBO'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscription_packages' AND column_name = 'tier'
  ) THEN
    ALTER TABLE subscription_packages 
    ADD COLUMN tier text NOT NULL DEFAULT 'starter'
    CHECK (tier IN ('starter', 'serius', 'full_prep', 'lifetime'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscription_packages' AND column_name = 'sessions_per_subject'
  ) THEN
    ALTER TABLE subscription_packages 
    ADD COLUMN sessions_per_subject integer;
  END IF;
END $$;

-- Add language_mode to user_subscriptions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_subscriptions' AND column_name = 'language_mode'
  ) THEN
    ALTER TABLE user_subscriptions 
    ADD COLUMN language_mode text NOT NULL DEFAULT 'CN'
    CHECK (language_mode IN ('CN', 'EN', 'COMBO'));
  END IF;
END $$;

-- Update existing packages to have proper tier values
UPDATE subscription_packages
SET tier = CASE
  WHEN set_count = 1 THEN 'starter'
  WHEN set_count = 5 THEN 'serius'
  WHEN set_count = 10 THEN 'full_prep'
  WHEN package_type = 'lifetime' THEN 'lifetime'
  ELSE 'starter'
END
WHERE tier = 'starter';

-- Update sessions_per_subject based on set_count
UPDATE subscription_packages
SET sessions_per_subject = set_count
WHERE sessions_per_subject IS NULL AND set_count IS NOT NULL;

-- For lifetime, set a high number
UPDATE subscription_packages
SET sessions_per_subject = 999
WHERE package_type = 'lifetime' AND sessions_per_subject IS NULL;
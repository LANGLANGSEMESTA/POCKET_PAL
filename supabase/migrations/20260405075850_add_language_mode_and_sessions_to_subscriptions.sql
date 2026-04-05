/*
  # Add Language Mode and Sessions Support to Subscriptions

  1. New Columns for subscription_packages
    - `language_mode` - Language mode of the package (CN, EN, or COMBO)
    - `sessions_per_subject` - Number of exam sessions per subject
    - `tier` - Package tier (starter, serius, full_prep, lifetime)
  
  2. New Columns for user_subscriptions
    - `language_mode` - Language mode of the user's subscription
    - `sessions_remaining` - Total sessions remaining across all subjects
    - `activated_at` - When the subscription was activated
    - `activated_by` - Admin who activated the subscription
    - `payment_ref` - Payment reference/proof
    - `notes` - Admin notes about the activation
    
  3. Security
    - All columns properly indexed for performance
    - RLS policies remain unchanged
*/

-- Add columns to subscription_packages
ALTER TABLE subscription_packages 
ADD COLUMN IF NOT EXISTS language_mode TEXT DEFAULT 'CN' CHECK (language_mode IN ('CN', 'EN', 'COMBO')),
ADD COLUMN IF NOT EXISTS sessions_per_subject INTEGER DEFAULT 5,
ADD COLUMN IF NOT EXISTS tier TEXT DEFAULT 'serius' CHECK (tier IN ('starter', 'serius', 'full_prep', 'lifetime'));

-- Add columns to user_subscriptions
ALTER TABLE user_subscriptions
ADD COLUMN IF NOT EXISTS language_mode TEXT DEFAULT 'CN' CHECK (language_mode IN ('CN', 'EN', 'COMBO')),
ADD COLUMN IF NOT EXISTS sessions_remaining INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS activated_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS activated_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS payment_ref TEXT,
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_language_mode ON user_subscriptions(language_mode);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_activated_by ON user_subscriptions(activated_by);
CREATE INDEX IF NOT EXISTS idx_subscription_packages_language_mode ON subscription_packages(language_mode);
CREATE INDEX IF NOT EXISTS idx_subscription_packages_tier ON subscription_packages(tier);
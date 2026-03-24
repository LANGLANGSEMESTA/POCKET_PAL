/*
  # Recreate Subscription and Coupon Tables

  1. Tables to Create/Fix
    - subscription_packages (with proper structure and admin access)
    - promo_coupons (fix RLS for admin access)
    - user_subscriptions
    - subscription_renewals
  
  2. Security
    - Enable RLS on all tables
    - Admins can view and manage all data
    - Users can view their own subscriptions
  
  3. Important Notes
    - Using is_user_admin() function for safe admin checks
    - Adding default sample data if tables are empty
*/

-- Create subscription_packages table
CREATE TABLE IF NOT EXISTS subscription_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  name_id text NOT NULL,
  description text,
  description_id text,
  
  price decimal(10,2) NOT NULL DEFAULT 0,
  price_idr decimal(10,2),
  price_usd decimal(10,2),
  original_price decimal(10,2),
  
  package_type text NOT NULL DEFAULT 'per_set' CHECK (package_type IN ('per_set', 'bulk', 'lifetime', 'subscription', 'free', 'single_subject', 'all_in_one')),
  
  set_count int,
  duration_days int,
  
  features jsonb DEFAULT '[]'::jsonb,
  is_popular boolean DEFAULT false,
  is_active boolean DEFAULT true,
  display_order int DEFAULT 0,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create user_subscriptions table
CREATE TABLE IF NOT EXISTS user_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  package_id uuid REFERENCES subscription_packages(id) ON DELETE SET NULL,
  
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  
  sets_purchased int DEFAULT 0,
  sets_remaining int,
  
  total_paid decimal(10,2) DEFAULT 0,
  last_payment_at timestamptz,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  
  UNIQUE(user_id, package_id, starts_at)
);

-- Create subscription_renewals table
CREATE TABLE IF NOT EXISTS subscription_renewals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_subscription_id uuid NOT NULL REFERENCES user_subscriptions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  renewed_from timestamptz,
  renewed_to timestamptz,
  sets_added int DEFAULT 0,
  amount_paid decimal(10,2) NOT NULL,
  
  payment_record_id uuid REFERENCES payment_records(id),
  
  created_at timestamptz DEFAULT now()
);

-- Add missing columns to promo_coupons if needed
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'promo_coupons' AND column_name = 'max_claims_per_user'
  ) THEN
    ALTER TABLE promo_coupons ADD COLUMN max_claims_per_user int DEFAULT 1;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'promo_coupons' AND column_name = 'created_by'
  ) THEN
    ALTER TABLE promo_coupons ADD COLUMN created_by uuid REFERENCES auth.users(id);
  END IF;
END $$;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_subscription_packages_active ON subscription_packages(is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user ON user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_status ON user_subscriptions(user_id, status, expires_at);
CREATE INDEX IF NOT EXISTS idx_subscription_renewals_user ON subscription_renewals(user_id);
CREATE INDEX IF NOT EXISTS idx_promo_coupons_code ON promo_coupons(code);

-- Enable RLS
ALTER TABLE subscription_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_renewals ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Anyone can view active packages" ON subscription_packages;
DROP POLICY IF EXISTS "Admins can manage packages" ON subscription_packages;
DROP POLICY IF EXISTS "Users can view own subscriptions" ON user_subscriptions;
DROP POLICY IF EXISTS "Admins can view all subscriptions" ON user_subscriptions;
DROP POLICY IF EXISTS "Admins can manage subscriptions" ON user_subscriptions;
DROP POLICY IF EXISTS "Users can view own renewal history" ON subscription_renewals;
DROP POLICY IF EXISTS "Admins can view all renewals" ON subscription_renewals;
DROP POLICY IF EXISTS "Admins can manage coupons" ON promo_coupons;
DROP POLICY IF EXISTS "Admins can view all coupons" ON promo_coupons;

-- RLS Policies for subscription_packages
CREATE POLICY "Anyone can view active packages"
  ON subscription_packages FOR SELECT
  TO authenticated
  USING (is_active = true OR is_user_admin());

CREATE POLICY "Admins can insert packages"
  ON subscription_packages FOR INSERT
  TO authenticated
  WITH CHECK (is_user_admin());

CREATE POLICY "Admins can update packages"
  ON subscription_packages FOR UPDATE
  TO authenticated
  USING (is_user_admin())
  WITH CHECK (is_user_admin());

CREATE POLICY "Admins can delete packages"
  ON subscription_packages FOR DELETE
  TO authenticated
  USING (is_user_admin());

-- RLS Policies for user_subscriptions
CREATE POLICY "Users can view own subscriptions"
  ON user_subscriptions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR is_user_admin());

CREATE POLICY "Admins can insert subscriptions"
  ON user_subscriptions FOR INSERT
  TO authenticated
  WITH CHECK (is_user_admin());

CREATE POLICY "Admins can update subscriptions"
  ON user_subscriptions FOR UPDATE
  TO authenticated
  USING (is_user_admin())
  WITH CHECK (is_user_admin());

CREATE POLICY "Admins can delete subscriptions"
  ON user_subscriptions FOR DELETE
  TO authenticated
  USING (is_user_admin());

-- RLS Policies for subscription_renewals
CREATE POLICY "Users can view own renewals"
  ON subscription_renewals FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR is_user_admin());

-- RLS Policies for promo_coupons
CREATE POLICY "Admins can view all coupons"
  ON promo_coupons FOR SELECT
  TO authenticated
  USING (is_user_admin());

CREATE POLICY "Admins can insert coupons"
  ON promo_coupons FOR INSERT
  TO authenticated
  WITH CHECK (is_user_admin());

CREATE POLICY "Admins can update coupons"
  ON promo_coupons FOR UPDATE
  TO authenticated
  USING (is_user_admin())
  WITH CHECK (is_user_admin());

CREATE POLICY "Admins can delete coupons"
  ON promo_coupons FOR DELETE
  TO authenticated
  USING (is_user_admin());

-- Insert default packages if none exist
INSERT INTO subscription_packages (name, name_id, description, description_id, price, price_idr, price_usd, package_type, set_count, duration_days, display_order, is_popular, features)
SELECT * FROM (VALUES 
  ('1 Set Package', '1 Paket Set', 'Access to 1 question set for 30 days', 'Akses 1 set soal selama 30 hari', 1.50, 25000, 1.50, 'per_set', 1, 30, 1, false, '["30 days access", "1 question set", "Detailed explanations"]'::jsonb),
  ('5 Set Package', '5 Paket Set', 'Access to 5 question sets for 60 days', 'Akses 5 set soal selama 60 hari', 6.00, 100000, 6.00, 'bulk', 5, 60, 2, true, '["60 days access", "5 question sets", "Detailed explanations", "Progress tracking"]'::jsonb),
  ('10 Set Package', '10 Paket Set', 'Access to 10 question sets for 90 days', 'Akses 10 set soal selama 90 hari', 10.00, 180000, 10.00, 'bulk', 10, 90, 3, false, '["90 days access", "10 question sets", "Detailed explanations", "Progress tracking", "Priority support"]'::jsonb),
  ('Lifetime Access', 'Akses Selamanya', 'Unlimited access to all question sets forever', 'Akses unlimited semua soal selamanya', 30.00, 500000, 30.00, 'lifetime', NULL, NULL, 4, true, '["Lifetime access", "All question sets", "Future updates included", "Detailed explanations", "Progress tracking", "Priority support"]'::jsonb)
) AS v(name, name_id, description, description_id, price, price_idr, price_usd, package_type, set_count, duration_days, display_order, is_popular, features)
WHERE NOT EXISTS (SELECT 1 FROM subscription_packages);

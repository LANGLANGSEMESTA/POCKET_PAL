/*
  # Subscription Package System
  
  1. New Tables
    - `subscription_packages`
      - Package definitions (1 set, 5 sets, 10 sets, lifetime, etc.)
      - Price, duration, set count, features
    - `user_subscriptions`
      - Active user subscriptions with expiry dates
      - Links to packages and tracks renewal history
    - `subscription_renewals`
      - History of all subscription renewals/purchases
  
  2. Changes to Existing Tables
    - Add `subscription_id` to user_set_access for tracking
    - Add `expires_at` to user_set_access
  
  3. Security
    - Enable RLS on all new tables
    - Admin can manage packages
    - Users can view their own subscriptions
    - Auto-renewal logic via triggers
  
  4. Features
    - Flexible package system (per-set, bulk, lifetime)
    - Auto-extend expiry on new purchase
    - Admin override for user subscriptions
*/

-- Subscription Packages Table
CREATE TABLE IF NOT EXISTS subscription_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  name_id text NOT NULL, -- indonesia translation
  description text,
  description_id text,
  
  -- Pricing
  price decimal(10,2) NOT NULL DEFAULT 0,
  original_price decimal(10,2), -- for showing discounts
  
  -- Package Type
  package_type text NOT NULL CHECK (package_type IN ('per_set', 'bulk', 'lifetime', 'subscription')),
  
  -- Limits
  set_count int, -- how many sets included (null = unlimited for lifetime)
  duration_days int, -- how long access lasts (null = lifetime)
  
  -- Features
  features jsonb DEFAULT '[]'::jsonb,
  is_popular boolean DEFAULT false,
  is_active boolean DEFAULT true,
  display_order int DEFAULT 0,
  
  -- Metadata
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- User Subscriptions Table
CREATE TABLE IF NOT EXISTS user_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  package_id uuid REFERENCES subscription_packages(id) ON DELETE SET NULL,
  
  -- Subscription Details
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz, -- null = lifetime
  
  -- Tracking
  sets_purchased int DEFAULT 0, -- total sets purchased under this subscription
  sets_remaining int, -- for bulk packages
  
  -- Payment
  total_paid decimal(10,2) DEFAULT 0,
  last_payment_at timestamptz,
  
  -- Metadata
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  
  UNIQUE(user_id, package_id, starts_at)
);

-- Subscription Renewals History
CREATE TABLE IF NOT EXISTS subscription_renewals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_subscription_id uuid NOT NULL REFERENCES user_subscriptions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Renewal Details
  renewed_from timestamptz,
  renewed_to timestamptz,
  sets_added int DEFAULT 0,
  amount_paid decimal(10,2) NOT NULL,
  
  -- Payment Reference
  payment_record_id uuid REFERENCES payment_records(id),
  
  -- Metadata
  created_at timestamptz DEFAULT now()
);

-- Add subscription tracking to user_set_access
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_set_access' AND column_name = 'subscription_id'
  ) THEN
    ALTER TABLE user_set_access ADD COLUMN subscription_id uuid REFERENCES user_subscriptions(id);
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_set_access' AND column_name = 'expires_at'
  ) THEN
    ALTER TABLE user_set_access ADD COLUMN expires_at timestamptz;
  END IF;
END $$;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_subscription_packages_active ON subscription_packages(is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user ON user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_status ON user_subscriptions(user_id, status, expires_at);
CREATE INDEX IF NOT EXISTS idx_subscription_renewals_user ON subscription_renewals(user_id);
CREATE INDEX IF NOT EXISTS idx_user_set_access_subscription ON user_set_access(subscription_id);
CREATE INDEX IF NOT EXISTS idx_user_set_access_expiry ON user_set_access(user_id, expires_at) WHERE expires_at IS NOT NULL;

-- Enable RLS
ALTER TABLE subscription_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_renewals ENABLE ROW LEVEL SECURITY;

-- RLS Policies for subscription_packages
CREATE POLICY "Anyone can view active packages"
  ON subscription_packages FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Admins can manage packages"
  ON subscription_packages FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users 
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- RLS Policies for user_subscriptions
CREATE POLICY "Users can view own subscriptions"
  ON user_subscriptions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can view all subscriptions"
  ON user_subscriptions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users 
      WHERE admin_users.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage subscriptions"
  ON user_subscriptions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users 
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- RLS Policies for subscription_renewals
CREATE POLICY "Users can view own renewal history"
  ON subscription_renewals FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can view all renewals"
  ON subscription_renewals FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users 
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- Function to auto-expire subscriptions
CREATE OR REPLACE FUNCTION check_subscription_expiry()
RETURNS trigger AS $$
BEGIN
  -- Mark as expired if past expiry date
  IF NEW.expires_at IS NOT NULL AND NEW.expires_at < now() AND NEW.status = 'active' THEN
    NEW.status := 'expired';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_check_subscription_expiry
  BEFORE UPDATE ON user_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION check_subscription_expiry();

-- Function to handle subscription purchase/renewal
CREATE OR REPLACE FUNCTION handle_subscription_purchase(
  p_user_id uuid,
  p_package_id uuid,
  p_set_id uuid,
  p_amount_paid decimal,
  p_payment_record_id uuid DEFAULT NULL
)
RETURNS uuid AS $$
DECLARE
  v_package subscription_packages;
  v_subscription user_subscriptions;
  v_new_expiry timestamptz;
  v_renewal_id uuid;
BEGIN
  -- Get package details
  SELECT * INTO v_package FROM subscription_packages WHERE id = p_package_id;
  
  IF v_package IS NULL THEN
    RAISE EXCEPTION 'Package not found';
  END IF;
  
  -- Find or create active subscription
  SELECT * INTO v_subscription 
  FROM user_subscriptions 
  WHERE user_id = p_user_id 
    AND package_id = p_package_id 
    AND status = 'active'
  ORDER BY created_at DESC
  LIMIT 1;
  
  -- Calculate new expiry date
  IF v_package.duration_days IS NULL THEN
    -- Lifetime package
    v_new_expiry := NULL;
  ELSIF v_subscription.id IS NOT NULL AND v_subscription.expires_at IS NOT NULL AND v_subscription.expires_at > now() THEN
    -- Extend from current expiry
    v_new_expiry := v_subscription.expires_at + (v_package.duration_days || ' days')::interval;
  ELSE
    -- New expiry from now
    v_new_expiry := now() + (v_package.duration_days || ' days')::interval;
  END IF;
  
  -- Create or update subscription
  IF v_subscription.id IS NULL THEN
    INSERT INTO user_subscriptions (
      user_id, package_id, expires_at, sets_purchased, sets_remaining, total_paid, last_payment_at
    ) VALUES (
      p_user_id, p_package_id, v_new_expiry, 1,
      CASE WHEN v_package.set_count IS NOT NULL THEN v_package.set_count - 1 ELSE NULL END,
      p_amount_paid, now()
    ) RETURNING * INTO v_subscription;
  ELSE
    UPDATE user_subscriptions SET
      expires_at = v_new_expiry,
      sets_purchased = sets_purchased + 1,
      sets_remaining = CASE WHEN sets_remaining IS NOT NULL THEN sets_remaining - 1 ELSE NULL END,
      total_paid = total_paid + p_amount_paid,
      last_payment_at = now(),
      updated_at = now()
    WHERE id = v_subscription.id
    RETURNING * INTO v_subscription;
  END IF;
  
  -- Record renewal
  INSERT INTO subscription_renewals (
    user_subscription_id, user_id, renewed_from, renewed_to, sets_added, amount_paid, payment_record_id
  ) VALUES (
    v_subscription.id, p_user_id, 
    CASE WHEN v_subscription.expires_at IS NOT NULL THEN v_subscription.expires_at - (v_package.duration_days || ' days')::interval ELSE NULL END,
    v_new_expiry, 1, p_amount_paid, p_payment_record_id
  ) RETURNING id INTO v_renewal_id;
  
  -- Update or create user_set_access
  INSERT INTO user_set_access (user_id, question_set_id, subscription_id, expires_at, purchased_at)
  VALUES (p_user_id, p_set_id, v_subscription.id, v_new_expiry, now())
  ON CONFLICT (user_id, question_set_id) 
  DO UPDATE SET
    subscription_id = v_subscription.id,
    expires_at = v_new_expiry,
    updated_at = now();
  
  RETURN v_subscription.id;
END;
$$ LANGUAGE plpgsql;

-- Insert default packages
INSERT INTO subscription_packages (name, name_id, description, description_id, price, package_type, set_count, duration_days, display_order, is_popular)
VALUES 
  ('1 Set Soal', '1 Set Soal', 'Akses 1 set soal selama 30 hari', 'Akses 1 set soal selama 30 hari', 25000, 'per_set', 1, 30, 1, false),
  ('5 Set Soal', '5 Set Soal', 'Akses 5 set soal selama 60 hari', 'Akses 5 set soal selama 60 hari', 100000, 'bulk', 5, 60, 2, true),
  ('10 Set Soal', '10 Set Soal', 'Akses 10 set soal selama 90 hari', 'Akses 10 set soal selama 90 hari', 180000, 'bulk', 10, 90, 3, false),
  ('Lifetime Access', 'Akses Selamanya', 'Akses unlimited semua soal selamanya', 'Akses unlimited semua soal selamanya', 500000, 'lifetime', NULL, NULL, 4, true)
ON CONFLICT DO NOTHING;

-- Update timestamp trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_subscription_packages_updated_at BEFORE UPDATE ON subscription_packages
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_subscriptions_updated_at BEFORE UPDATE ON user_subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

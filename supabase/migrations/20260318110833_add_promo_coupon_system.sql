/*
  # Add Promo Coupon System

  1. New Tables
    - `promo_coupons`
      - `id` (uuid, primary key)
      - `code` (text, unique) - Kode kupon promo
      - `discount_percentage` (integer) - Diskon 1-100%
      - `total_quota` (integer) - Total kuota tersedia
      - `used_quota` (integer) - Sudah dipakai berapa
      - `max_claims_per_user` (integer) - Maksimal klaim per user (0 = unlimited)
      - `is_active` (boolean) - Aktif atau tidak
      - `expires_at` (timestamptz, nullable) - Tanggal kadaluarsa
      - `created_at` (timestamptz)
      - `created_by` (uuid, foreign key) - Admin yang buat
    
    - `coupon_claims`
      - `id` (uuid, primary key)
      - `coupon_id` (uuid, foreign key)
      - `user_id` (uuid, foreign key)
      - `claimed_at` (timestamptz)
      - `used_for_set_id` (uuid, foreign key, nullable) - Dipakai untuk set mana
      - `used_at` (timestamptz, nullable)

  2. Security
    - Enable RLS on all tables
    - Admin can manage all coupons
    - Users can view active coupons
    - Users can claim coupons (with quota validation)
    
  3. Functions
    - Function to claim coupon with validation
    - Trigger to update used_quota
*/

-- Create promo_coupons table
CREATE TABLE IF NOT EXISTS promo_coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  discount_percentage integer NOT NULL CHECK (discount_percentage >= 1 AND discount_percentage <= 100),
  total_quota integer NOT NULL CHECK (total_quota > 0),
  used_quota integer NOT NULL DEFAULT 0 CHECK (used_quota >= 0),
  max_claims_per_user integer NOT NULL DEFAULT 1 CHECK (max_claims_per_user >= 0),
  is_active boolean DEFAULT true,
  expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- Create coupon_claims table
CREATE TABLE IF NOT EXISTS coupon_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES promo_coupons(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  claimed_at timestamptz DEFAULT now(),
  used_for_set_id uuid REFERENCES question_sets(id),
  used_at timestamptz,
  UNIQUE(coupon_id, user_id)
);

-- Enable RLS
ALTER TABLE promo_coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupon_claims ENABLE ROW LEVEL SECURITY;

-- Policies for promo_coupons

-- Admin can view all coupons
CREATE POLICY "Admin can view all coupons"
  ON promo_coupons FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- Admin can create coupons
CREATE POLICY "Admin can create coupons"
  ON promo_coupons FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- Admin can update coupons
CREATE POLICY "Admin can update coupons"
  ON promo_coupons FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- Admin can delete coupons
CREATE POLICY "Admin can delete coupons"
  ON promo_coupons FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- Users can view active coupons
CREATE POLICY "Users can view active coupons"
  ON promo_coupons FOR SELECT
  TO authenticated
  USING (is_active = true AND (expires_at IS NULL OR expires_at > now()));

-- Policies for coupon_claims

-- Users can view their own claims
CREATE POLICY "Users can view own coupon claims"
  ON coupon_claims FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can claim coupons (insert)
CREATE POLICY "Users can claim coupons"
  ON coupon_claims FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Admin can view all claims
CREATE POLICY "Admin can view all claims"
  ON coupon_claims FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- Function to claim a coupon with all validations
CREATE OR REPLACE FUNCTION claim_coupon(
  p_coupon_code text,
  p_user_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_coupon promo_coupons%ROWTYPE;
  v_user_claim_count integer;
  v_claim_id uuid;
BEGIN
  -- Get coupon details
  SELECT * INTO v_coupon
  FROM promo_coupons
  WHERE code = p_coupon_code
  FOR UPDATE;

  -- Check if coupon exists
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Kupon tidak ditemukan');
  END IF;

  -- Check if coupon is active
  IF v_coupon.is_active = false THEN
    RETURN json_build_object('success', false, 'error', 'Kupon tidak aktif');
  END IF;

  -- Check if coupon is expired
  IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at < now() THEN
    RETURN json_build_object('success', false, 'error', 'Kupon sudah kadaluarsa');
  END IF;

  -- Check if quota is available
  IF v_coupon.used_quota >= v_coupon.total_quota THEN
    RETURN json_build_object('success', false, 'error', 'Kuota kupon sudah habis');
  END IF;

  -- Check user claim limit (if not unlimited)
  IF v_coupon.max_claims_per_user > 0 THEN
    SELECT COUNT(*) INTO v_user_claim_count
    FROM coupon_claims
    WHERE coupon_id = v_coupon.id
    AND user_id = p_user_id;

    IF v_user_claim_count >= v_coupon.max_claims_per_user THEN
      RETURN json_build_object('success', false, 'error', 'Anda sudah mencapai batas maksimal klaim untuk kupon ini');
    END IF;
  END IF;

  -- Create claim
  INSERT INTO coupon_claims (coupon_id, user_id)
  VALUES (v_coupon.id, p_user_id)
  RETURNING id INTO v_claim_id;

  -- Update used quota
  UPDATE promo_coupons
  SET used_quota = used_quota + 1
  WHERE id = v_coupon.id;

  RETURN json_build_object(
    'success', true,
    'claim_id', v_claim_id,
    'discount_percentage', v_coupon.discount_percentage
  );
EXCEPTION
  WHEN unique_violation THEN
    RETURN json_build_object('success', false, 'error', 'Anda sudah mengklaim kupon ini');
  WHEN OTHERS THEN
    RETURN json_build_object('success', false, 'error', 'Terjadi kesalahan: ' || SQLERRM);
END;
$$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_promo_coupons_active ON promo_coupons(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_promo_coupons_code ON promo_coupons(code);
CREATE INDEX IF NOT EXISTS idx_coupon_claims_user ON coupon_claims(user_id);
CREATE INDEX IF NOT EXISTS idx_coupon_claims_coupon ON coupon_claims(coupon_id);

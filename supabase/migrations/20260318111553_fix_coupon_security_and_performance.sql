/*
  # Fix Coupon System Security and Performance Issues

  1. Performance Fixes
    - Add missing indexes for foreign keys
    - Optimize RLS policies with (select auth.uid())
    
  2. Security Fixes
    - Fix function search_path
    - Optimize RLS policy evaluation
*/

-- Add missing indexes for foreign keys
CREATE INDEX IF NOT EXISTS idx_coupon_claims_used_for_set_id 
  ON coupon_claims(used_for_set_id);

CREATE INDEX IF NOT EXISTS idx_promo_coupons_created_by 
  ON promo_coupons(created_by);

-- Drop existing policies
DROP POLICY IF EXISTS "Admin can view all coupons" ON promo_coupons;
DROP POLICY IF EXISTS "Admin can create coupons" ON promo_coupons;
DROP POLICY IF EXISTS "Admin can update coupons" ON promo_coupons;
DROP POLICY IF EXISTS "Admin can delete coupons" ON promo_coupons;
DROP POLICY IF EXISTS "Users can view active coupons" ON promo_coupons;
DROP POLICY IF EXISTS "Users can view own coupon claims" ON coupon_claims;
DROP POLICY IF EXISTS "Users can claim coupons" ON coupon_claims;
DROP POLICY IF EXISTS "Admin can view all claims" ON coupon_claims;

-- Recreate policies with optimized auth.uid() calls

-- Policies for promo_coupons
CREATE POLICY "Admin can view all coupons"
  ON promo_coupons FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Admin can create coupons"
  ON promo_coupons FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Admin can update coupons"
  ON promo_coupons FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Admin can delete coupons"
  ON promo_coupons FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Users can view active coupons"
  ON promo_coupons FOR SELECT
  TO authenticated
  USING (is_active = true AND (expires_at IS NULL OR expires_at > now()));

-- Policies for coupon_claims
CREATE POLICY "Users can view own coupon claims"
  ON coupon_claims FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can claim coupons"
  ON coupon_claims FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Admin can view all claims"
  ON coupon_claims FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = (SELECT auth.uid())
    )
  );

-- Fix function search_path by recreating with stable search_path
DROP FUNCTION IF EXISTS claim_coupon(text, uuid);

CREATE OR REPLACE FUNCTION claim_coupon(
  p_coupon_code text,
  p_user_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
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

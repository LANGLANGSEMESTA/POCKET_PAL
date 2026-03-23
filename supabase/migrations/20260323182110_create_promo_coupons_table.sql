/*
  # Create Promo Coupons Table

  1. New Tables
    - `promo_coupons`
      - `id` (uuid, primary key)
      - `code` (text, unique) - coupon code
      - `discount_percentage` (numeric) - discount amount
      - `total_quota` (integer) - total uses allowed
      - `used_quota` (integer) - times used
      - `is_active` (boolean) - whether coupon is active
      - `expires_at` (timestamptz) - expiration date
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS
    - Public read access for active coupons
    - Admin-only write access
*/

CREATE TABLE IF NOT EXISTS promo_coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  discount_percentage numeric NOT NULL DEFAULT 0 CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
  total_quota integer NOT NULL DEFAULT 0,
  used_quota integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE promo_coupons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active coupons"
  ON promo_coupons
  FOR SELECT
  USING (is_active = true AND (expires_at IS NULL OR expires_at > now()));

CREATE POLICY "Admins can manage coupons"
  ON promo_coupons
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_promo_coupons_code ON promo_coupons(code);
CREATE INDEX IF NOT EXISTS idx_promo_coupons_is_active ON promo_coupons(is_active);
CREATE INDEX IF NOT EXISTS idx_promo_coupons_expires_at ON promo_coupons(expires_at);
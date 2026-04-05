/*
  # Add Dual Currency Pricing Support

  1. New Columns
    - `price_usd` - Price in USD for international users
    - Rename `price` to `price_idr` for clarity (keep both for compatibility)
  
  2. Changes
    - Add price_usd column
    - Set default conversions (1 USD ≈ 15,700 IDR)
    - Future packages should set both prices explicitly
*/

-- Add price_usd column
ALTER TABLE subscription_packages
ADD COLUMN IF NOT EXISTS price_usd NUMERIC DEFAULT 0;

-- Update existing packages with approximate USD conversion
-- Assuming 1 USD = 15,700 IDR
UPDATE subscription_packages
SET price_usd = ROUND(price / 15700, 2)
WHERE price_usd = 0;

-- Add comment for clarity
COMMENT ON COLUMN subscription_packages.price IS 'Price in Indonesian Rupiah (IDR)';
COMMENT ON COLUMN subscription_packages.price_usd IS 'Price in US Dollars (USD)';

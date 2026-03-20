/*
  # Add Dual Currency Pricing (IDR/USD)

  1. Schema Changes
    - Add `price_usd` column to subscription_packages
    - Add `price_idr` column for clarity

  2. Migration Strategy
    - Migrate existing `price` to `price_idr`
    - Auto-calculate USD prices
*/

-- Add USD and IDR pricing columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'subscription_packages' AND column_name = 'price_usd'
  ) THEN
    ALTER TABLE subscription_packages ADD COLUMN price_usd decimal(10,2);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'subscription_packages' AND column_name = 'price_idr'
  ) THEN
    ALTER TABLE subscription_packages ADD COLUMN price_idr decimal(10,2);
  END IF;
END $$;

-- Migrate existing price to price_idr
UPDATE subscription_packages
SET price_idr = price
WHERE price_idr IS NULL AND price IS NOT NULL;

-- Set default USD prices (approximate conversion rate 1 USD = 15000 IDR)
UPDATE subscription_packages
SET price_usd = ROUND(price_idr / 15000, 2)
WHERE price_usd IS NULL AND price_idr IS NOT NULL;
/*
  # Add New Package Types and Subscription Tiers

  1. Changes
    - Extend package_type constraint to include new types: 'single_subject', 'all_in_one', 'free'
    - Add 3 new subscription packages:
      * TIER 1: STARTER (Free) - 1 Free Question Set
      * TIER 2: SINGLE SUBJECT - IDR 99,000 / $7 - 3 months access to 1 subject
      * TIER 3: ALL-IN-ONE PRO - IDR 299,000 / $20 - 6 months ALL subjects + mockups + analytics
    
  2. New Package Types
    - `free` - Free tier packages
    - `single_subject` - Single subject access packages
    - `all_in_one` - Comprehensive all-access packages
    
  3. Security
    - No RLS changes needed (inherits from existing subscription_packages policies)
*/

-- Drop and recreate the constraint to include new package types
ALTER TABLE subscription_packages 
  DROP CONSTRAINT IF EXISTS subscription_packages_package_type_check;

ALTER TABLE subscription_packages
  ADD CONSTRAINT subscription_packages_package_type_check 
  CHECK (package_type IN ('per_set', 'bulk', 'lifetime', 'subscription', 'free', 'single_subject', 'all_in_one'));

-- Insert TIER 1: STARTER (Free)
INSERT INTO subscription_packages (
  name,
  name_id,
  description,
  description_id,
  price_idr,
  price_usd,
  package_type,
  set_count,
  duration_days,
  features,
  is_popular,
  is_active,
  display_order
) VALUES (
  'STARTER',
  'STARTER',
  '1 Free Question Set',
  '1 Set Soal Gratis',
  '0',
  '0',
  'free',
  1,
  30,
  '["1 Free Question Set", "Basic Access", "30 Days Validity"]',
  false,
  true,
  5
)
ON CONFLICT DO NOTHING;

-- Insert TIER 2: SINGLE SUBJECT
INSERT INTO subscription_packages (
  name,
  name_id,
  description,
  description_id,
  price_idr,
  price_usd,
  package_type,
  set_count,
  duration_days,
  features,
  is_popular,
  is_active,
  display_order
) VALUES (
  'SINGLE SUBJECT',
  'SINGLE SUBJECT',
  '3 months access to 1 subject (Math, Physics, or Chemistry)',
  'Akses 3 bulan untuk 1 mata pelajaran (Matematika, Fisika, atau Kimia)',
  '99000',
  '7',
  'single_subject',
  NULL,
  90,
  '["Access to 1 Subject", "Math, Physics, or Chemistry", "3 Months Access", "Full Question Bank"]',
  false,
  true,
  6
)
ON CONFLICT DO NOTHING;

-- Insert TIER 3: ALL-IN-ONE PRO (Best Value)
INSERT INTO subscription_packages (
  name,
  name_id,
  description,
  description_id,
  price_idr,
  price_usd,
  package_type,
  set_count,
  duration_days,
  features,
  is_popular,
  is_active,
  display_order
) VALUES (
  'ALL-IN-ONE PRO',
  'ALL-IN-ONE PRO',
  '6 months access to ALL subjects + ALL 60-min Mockup Simulators + Progress Analytics',
  'Akses 6 bulan untuk SEMUA mata pelajaran + SEMUA Simulator Mockup 60 menit + Analisis Progres',
  '299000',
  '20',
  'all_in_one',
  NULL,
  180,
  '["Access to ALL Subjects", "ALL 60-min Mockup Simulators", "Progress Analytics", "6 Months Access", "Priority Support", "Full Question Bank"]',
  true,
  true,
  7
)
ON CONFLICT DO NOTHING;

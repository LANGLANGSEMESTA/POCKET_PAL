/*
  # Add Site Settings Management

  1. New Tables
    - `site_settings`
      - `id` (uuid, primary key)
      - `key` (text, unique) - Setting identifier (e.g., 'site_title', 'contact_email')
      - `value` (text) - Setting value
      - `description` (text) - Description of what this setting does
      - `category` (text) - Category for grouping (e.g., 'general', 'contact', 'legal')
      - `updated_at` (timestamptz)
      - `updated_by` (uuid) - Admin who last updated

  2. Security
    - Enable RLS on `site_settings` table
    - Public read access for all settings
    - Only admins can update settings

  3. Initial Data
    - Populate with default site settings
*/

-- Create site_settings table
CREATE TABLE IF NOT EXISTS site_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text NOT NULL DEFAULT '',
  description text,
  category text NOT NULL DEFAULT 'general',
  updated_at timestamptz DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

-- Public can read all settings
CREATE POLICY "Anyone can read site settings"
  ON site_settings
  FOR SELECT
  TO public
  USING (true);

-- Only admins can update settings
CREATE POLICY "Admins can update site settings"
  ON site_settings
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- Only admins can insert settings
CREATE POLICY "Admins can insert site settings"
  ON site_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_site_settings_key ON site_settings(key);
CREATE INDEX IF NOT EXISTS idx_site_settings_category ON site_settings(category);

-- Insert default site settings
INSERT INTO site_settings (key, value, description, category) VALUES
  ('site_title', 'CSCA Gateway', 'Main site title displayed in header and footer', 'general'),
  ('site_tagline', 'Platform simulasi ujian CSCA terpercaya untuk persiapan ujian Anda.', 'Site tagline or description', 'general'),
  ('curriculum_year', '2026', 'Current CSCA curriculum year', 'general'),
  ('contact_email', 'hello@cscagateway.com', 'Contact email address', 'contact'),
  ('contact_phone', '+62 811-8555-415', 'Contact phone number', 'contact'),
  ('facebook_url', '#', 'Facebook page URL', 'social'),
  ('twitter_url', '#', 'Twitter/X profile URL', 'social'),
  ('instagram_url', '#', 'Instagram profile URL', 'social'),
  ('linkedin_url', '#', 'LinkedIn profile URL', 'social'),
  ('privacy_policy_url', '/privacy', 'Privacy policy page URL', 'legal'),
  ('terms_url', '/terms', 'Terms of service page URL', 'legal'),
  ('refund_policy_url', '/refund', 'Refund policy page URL', 'legal')
ON CONFLICT (key) DO NOTHING;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_site_settings_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  NEW.updated_by = auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-update timestamp
DROP TRIGGER IF EXISTS site_settings_updated_at ON site_settings;
CREATE TRIGGER site_settings_updated_at
  BEFORE UPDATE ON site_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_site_settings_timestamp();

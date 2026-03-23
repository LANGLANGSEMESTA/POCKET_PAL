/*
  # Create site_settings table
  
  1. New Tables
    - `site_settings` - Stores key-value pairs for site configuration
      - `key` (text, primary key) - Setting name
      - `value` (text) - Setting value
      - `created_at` (timestamptz) - When created
      - `updated_at` (timestamptz) - When last updated
  
  2. Security
    - Enable RLS
    - Public read access for all settings
    - Only admins can modify settings
  
  3. Default Data
    - Insert default site configuration values
*/

-- Create site_settings table
CREATE TABLE IF NOT EXISTS site_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

-- Everyone can read settings (needed for footer/landing page)
CREATE POLICY "Anyone can read site settings"
  ON site_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Only admins can insert
CREATE POLICY "Admins can insert site settings"
  ON site_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users WHERE user_id = auth.uid()
    )
  );

-- Only admins can update
CREATE POLICY "Admins can update site settings"
  ON site_settings
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users WHERE user_id = auth.uid()
    )
  );

-- Only admins can delete
CREATE POLICY "Admins can delete site settings"
  ON site_settings
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users WHERE user_id = auth.uid()
    )
  );

-- Insert default values
INSERT INTO site_settings (key, value) VALUES
  ('site_title', 'CSCA Gateway'),
  ('site_tagline', 'Trusted CSCA exam simulation platform for your exam preparation.'),
  ('curriculum_year', '2026'),
  ('contact_email', 'hello@cscagateway.com'),
  ('contact_phone', '+62 811-8555-415'),
  ('facebook_url', ''),
  ('twitter_url', ''),
  ('instagram_url', ''),
  ('linkedin_url', '')
ON CONFLICT (key) DO NOTHING;

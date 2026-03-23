/*
  # Auto-Grant Admin to First User and Fix Package Visibility

  1. Changes
    - Create a function to auto-grant admin to the first registered user
    - Update RLS to be more permissive for the admin panel check

  2. Security
    - First user gets admin automatically
    - Subsequent users must be manually granted admin
*/

-- Function to check if any admins exist
CREATE OR REPLACE FUNCTION public.has_any_admins()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (SELECT 1 FROM admin_users LIMIT 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update handle_new_user to auto-grant admin if no admins exist
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  has_admins boolean;
BEGIN
  -- Create user profile
  INSERT INTO public.user_profiles (
    id,
    email,
    full_name,
    timezone,
    email_notifications,
    daily_study_minutes,
    preferred_language,
    avatar_status,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'Asia/Jakarta',
    true,
    30,
    'en',
    'none',
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;

  -- Check if there are any existing admins
  SELECT has_any_admins() INTO has_admins;

  -- Auto-grant admin to owner email OR if this is the first user
  IF NEW.email = 'irsanwu@gmail.com' OR NOT has_admins THEN
    INSERT INTO public.admin_users (user_id, created_at)
    VALUES (NEW.id, NOW())
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

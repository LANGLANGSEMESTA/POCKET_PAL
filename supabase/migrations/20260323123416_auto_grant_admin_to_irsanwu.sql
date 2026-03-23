/*
  # Auto-grant admin access to irsanwu@gmail.com

  1. Changes
    - Create trigger to automatically grant admin access when irsanwu@gmail.com registers
    - Grant admin to existing user if already registered

  2. Security
    - Only applies to the specific email irsanwu@gmail.com
*/

-- Function to auto-grant admin to irsanwu@gmail.com
CREATE OR REPLACE FUNCTION auto_grant_admin_to_owner()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if the new user is irsanwu@gmail.com
  IF NEW.email = 'irsanwu@gmail.com' THEN
    -- Grant admin access
    INSERT INTO admin_users (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS auto_grant_admin_trigger ON auth.users;
CREATE TRIGGER auto_grant_admin_trigger
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION auto_grant_admin_to_owner();

-- Grant admin to irsanwu@gmail.com if already exists
INSERT INTO admin_users (user_id)
SELECT id FROM auth.users WHERE email = 'irsanwu@gmail.com'
ON CONFLICT (user_id) DO NOTHING;
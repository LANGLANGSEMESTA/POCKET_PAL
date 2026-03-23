/*
  # Auto-create User Profile Trigger

  1. New Function
    - `handle_new_user()` - Automatically creates user_profile and grants initial access when new user signs up
  
  2. New Trigger
    - Fires AFTER INSERT on auth.users
    - Creates user_profile record with email from auth.users
    - Grants access to question set 1 as free trial
  
  3. Security
    - Function has SECURITY DEFINER to bypass RLS when creating initial records
    - Ensures every new user gets proper initial setup
*/

-- Function to handle new user creation
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_set_id uuid;
BEGIN
  -- Create user profile
  INSERT INTO public.user_profiles (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  
  -- Get the first question set
  SELECT id INTO v_set_id
  FROM public.question_sets
  WHERE set_number = 1
  LIMIT 1;
  
  -- Grant access to first set if it exists
  IF v_set_id IS NOT NULL THEN
    INSERT INTO public.user_set_access (user_id, set_id, has_access, payment_amount, payment_currency, payment_method)
    VALUES (NEW.id, v_set_id, true, 0, 'USD', 'free_trial')
    ON CONFLICT (user_id, set_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();
/*
  # Recreate New User Registration Trigger

  1. Problem
    - The trigger on auth.users doesn't exist
    - New users can sign up in auth but no profile is created
    - This breaks the registration flow

  2. Solution
    - Recreate the handle_new_user function
    - Recreate the trigger on auth.users table
    - Grant access to first free question set

  3. Security
    - Function uses SECURITY DEFINER to bypass RLS
    - Proper error handling to not block user creation
*/

-- Drop existing function and trigger if they exist
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user();

-- Create the function to handle new user creation
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_set_id uuid;
  v_email text;
BEGIN
  -- Get email from auth.users record
  v_email := COALESCE(NEW.email, NEW.raw_user_meta_data->>'email');
  
  -- Create user profile
  INSERT INTO public.user_profiles (
    id, 
    email, 
    full_name,
    role
  )
  VALUES (
    NEW.id, 
    v_email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User Baru'),
    'user'
  )
  ON CONFLICT (id) DO UPDATE
  SET 
    email = COALESCE(EXCLUDED.email, user_profiles.email),
    updated_at = now();
  
  -- Get the first free question set
  SELECT id INTO v_set_id
  FROM public.question_sets
  WHERE is_free = true
  ORDER BY set_number
  LIMIT 1;
  
  -- Grant access to first free set if it exists
  IF v_set_id IS NOT NULL THEN
    INSERT INTO public.user_set_access (
      user_id, 
      set_id, 
      has_access, 
      payment_amount, 
      payment_currency, 
      payment_method
    )
    VALUES (
      NEW.id, 
      v_set_id, 
      true, 
      0, 
      'USD', 
      'free_trial'
    )
    ON CONFLICT (user_id, set_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Log error but don't fail the user creation
  RAISE WARNING 'Error in handle_new_user for user %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

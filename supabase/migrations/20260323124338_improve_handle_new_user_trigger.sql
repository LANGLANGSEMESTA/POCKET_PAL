/*
  # Improve New User Trigger

  1. Changes
    - Handle null email values gracefully
    - Use COALESCE to provide fallback values
    - Add better error handling
  
  2. Security
    - Maintains SECURITY DEFINER for proper RLS bypass
*/

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_set_id uuid;
BEGIN
  -- Create user profile with email (handle null gracefully)
  INSERT INTO public.user_profiles (id, email)
  VALUES (NEW.id, COALESCE(NEW.email, NEW.raw_user_meta_data->>'email'))
  ON CONFLICT (id) DO UPDATE
  SET email = COALESCE(EXCLUDED.email, user_profiles.email);
  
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
EXCEPTION WHEN OTHERS THEN
  -- Log error but don't fail the user creation
  RAISE WARNING 'Error in handle_new_user: %', SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
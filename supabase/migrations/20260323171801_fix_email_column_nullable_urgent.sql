/*
  # Fix Email Column - Make it Nullable (URGENT)

  1. Problem
    - The email column in user_profiles is NOT NULL
    - This blocks the trigger from creating user profiles during registration
    - Users registered yesterday, but today registration is broken

  2. Solution
    - Make email column nullable
    - This allows the handle_new_user trigger to create profiles successfully

  3. Security
    - No RLS changes
    - Email will still be populated from auth.users when available
*/

-- Make email column nullable
ALTER TABLE public.user_profiles 
ALTER COLUMN email DROP NOT NULL;

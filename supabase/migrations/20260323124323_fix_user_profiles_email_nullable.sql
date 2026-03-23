/*
  # Fix User Profiles Email Column

  1. Changes
    - Make email column nullable to avoid trigger failures
    - Email will be populated from auth.users.email when available
  
  2. Security
    - No changes to RLS policies
*/

ALTER TABLE public.user_profiles 
ALTER COLUMN email DROP NOT NULL;
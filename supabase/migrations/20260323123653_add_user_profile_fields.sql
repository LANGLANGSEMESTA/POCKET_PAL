/*
  # Add User Profile Fields

  1. New Columns Added to user_profiles
    - `phone_number` (text) - User's contact phone number
    - `date_of_birth` (date) - User's birth date
    - `gender` (text) - User's gender (male/female/other/prefer_not_to_say)
    - `education_level` (text) - Current education level (sma/kuliah/lulus)
    - `school_name` (text) - Current school or university name
    - `target_university` (text) - Target university for CSCA exam
    - `graduation_year` (integer) - Expected graduation year
    - `avatar_url` (text) - Profile picture URL
    - `timezone` (text) - User's timezone preference
    - `email_notifications` (boolean) - Email notification preference
    - `study_goal_score` (integer) - Target CSCA score goal
    - `daily_study_minutes` (integer) - Daily study time goal in minutes
    - `bio` (text) - Short biography or about me section

  2. Notes
    - All new fields are optional (nullable)
    - Default values set for boolean fields
    - No RLS changes needed (existing policies cover new columns)
*/

-- Add personal information fields
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'phone_number'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN phone_number text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'date_of_birth'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN date_of_birth date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'gender'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN gender text CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say'));
  END IF;

  -- Add education information fields
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'education_level'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN education_level text CHECK (education_level IN ('sma', 'kuliah', 'lulus', 'other'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'school_name'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN school_name text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'target_university'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN target_university text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'graduation_year'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN graduation_year integer;
  END IF;

  -- Add account settings fields
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'avatar_url'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN avatar_url text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'timezone'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN timezone text DEFAULT 'Asia/Jakarta';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'email_notifications'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN email_notifications boolean DEFAULT true;
  END IF;

  -- Add study preferences fields
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'study_goal_score'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN study_goal_score integer CHECK (study_goal_score >= 0 AND study_goal_score <= 100);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'daily_study_minutes'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN daily_study_minutes integer DEFAULT 30 CHECK (daily_study_minutes >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'bio'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN bio text;
  END IF;
END $$;
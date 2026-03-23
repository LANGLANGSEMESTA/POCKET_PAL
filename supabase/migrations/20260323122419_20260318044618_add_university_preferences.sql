/*
  # Add University and Major Preferences

  1. Changes to Tables
    - Add columns to `exam_sessions` table:
      - `university_name` (text) - Selected university from QS World Rankings 2025
      - `major_name` (text) - Selected major/program of study
      - `university_logo_url` (text, nullable) - University logo/image URL for social sharing
  
  2. Notes
    - These fields will be used to personalize the exam experience
    - University background will appear in social sharing features
    - Data will be included in results and leaderboard displays
*/

DO $$
BEGIN
  -- Add university_name column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'exam_sessions' AND column_name = 'university_name'
  ) THEN
    ALTER TABLE exam_sessions ADD COLUMN university_name text;
  END IF;

  -- Add major_name column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'exam_sessions' AND column_name = 'major_name'
  ) THEN
    ALTER TABLE exam_sessions ADD COLUMN major_name text;
  END IF;

  -- Add university_logo_url column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'exam_sessions' AND column_name = 'university_logo_url'
  ) THEN
    ALTER TABLE exam_sessions ADD COLUMN university_logo_url text;
  END IF;
END $$;
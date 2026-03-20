/*
  # Add Attempt Tracking for Questions

  1. Changes
    - Add `attempt_count` column to `user_answers` table to track how many times user changed answer
    - Default value is 1 (first attempt)
  
  2. Purpose
    - Track student answer attempts for analytics
    - Enforce maximum 2 attempts per question rule
    - Provide insights into student behavior and difficulty patterns
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_answers' AND column_name = 'attempt_count'
  ) THEN
    ALTER TABLE user_answers ADD COLUMN attempt_count integer DEFAULT 1;
  END IF;
END $$;

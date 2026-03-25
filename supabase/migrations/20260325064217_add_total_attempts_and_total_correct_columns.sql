/*
  # Add tracking columns to question_bank
  
  1. Changes
    - Add `total_attempts` column (integer, default 0) - tracks total times this question was attempted
    - Add `total_correct` column (integer, default 0) - tracks total times this question was answered correctly
  
  2. Purpose
    - These columns work together with `avg_correct_rate` to provide comprehensive question analytics
    - Used for calculating difficulty scores and question effectiveness
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_bank' AND column_name = 'total_attempts'
  ) THEN
    ALTER TABLE question_bank ADD COLUMN total_attempts integer DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_bank' AND column_name = 'total_correct'
  ) THEN
    ALTER TABLE question_bank ADD COLUMN total_correct integer DEFAULT 0;
  END IF;
END $$;

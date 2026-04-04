/*
  # Add time tracking to user answers

  ## Changes
  - Add `time_spent_sec` column to `user_answers` table
  - Add `exam_mode` column to `exam_sessions` table ('exam' | 'practice')
  - Add indexes for performance

  ## Purpose
  Track how long each user spends on each question for both exam and practice modes
*/

-- Add time_spent_sec to user_answers
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_answers' AND column_name = 'time_spent_sec'
  ) THEN
    ALTER TABLE user_answers
    ADD COLUMN time_spent_sec integer DEFAULT 0;
  END IF;
END $$;

-- Add exam_mode to exam_sessions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'exam_sessions' AND column_name = 'exam_mode'
  ) THEN
    ALTER TABLE exam_sessions
    ADD COLUMN exam_mode text DEFAULT 'exam' CHECK (exam_mode IN ('exam', 'practice'));
  END IF;
END $$;

-- Add index for faster queries on time spent
CREATE INDEX IF NOT EXISTS idx_user_answers_time_spent
  ON user_answers(time_spent_sec)
  WHERE time_spent_sec > 90;

-- Add comment
COMMENT ON COLUMN user_answers.time_spent_sec IS 'Time spent on this question in seconds';
COMMENT ON COLUMN exam_sessions.exam_mode IS 'Exam mode: exam (timed, no feedback) or practice (instant feedback)';

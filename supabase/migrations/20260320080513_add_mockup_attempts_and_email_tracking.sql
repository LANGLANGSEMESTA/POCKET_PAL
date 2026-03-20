/*
  # Add Mockup Attempts and Email Expiry Tracking

  1. New Tables
    - `mockup_attempts`
      - Stores time-per-question and total time for each exam attempt
    - `expiry_email_log`
      - Tracks sent expiry warning emails

  2. Changes
    - Add `total_time_seconds` to exam_sessions
*/

-- Create mockup_attempts table
CREATE TABLE IF NOT EXISTS mockup_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id uuid REFERENCES exam_sessions(id) ON DELETE CASCADE,
  set_id uuid REFERENCES question_sets(id) ON DELETE CASCADE,
  
  score decimal(5,2) NOT NULL DEFAULT 0,
  total_time int NOT NULL DEFAULT 0,
  time_per_question jsonb DEFAULT '{}'::jsonb,
  
  created_at timestamptz DEFAULT now()
);

-- Add total_time_seconds to exam_sessions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'exam_sessions' AND column_name = 'total_time_seconds'
  ) THEN
    ALTER TABLE exam_sessions ADD COLUMN total_time_seconds int;
  END IF;
END $$;

-- Create expiry email log table
CREATE TABLE IF NOT EXISTS expiry_email_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription_id uuid REFERENCES user_subscriptions(id) ON DELETE CASCADE,
  
  email_type text NOT NULL CHECK (email_type IN ('7_day_warning', '1_day_warning', 'expired')),
  expires_at timestamptz NOT NULL,
  sent_at timestamptz DEFAULT now(),
  
  UNIQUE(user_id, subscription_id, email_type)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_mockup_attempts_user ON mockup_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_mockup_attempts_session ON mockup_attempts(session_id);
CREATE INDEX IF NOT EXISTS idx_expiry_email_log_user ON expiry_email_log(user_id);
CREATE INDEX IF NOT EXISTS idx_expiry_email_log_sent ON expiry_email_log(sent_at);

-- Enable RLS
ALTER TABLE mockup_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE expiry_email_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own attempts"
  ON mockup_attempts FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own attempts"
  ON mockup_attempts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can view all attempts"
  ON mockup_attempts FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users 
      WHERE admin_users.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view email logs"
  ON expiry_email_log FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users 
      WHERE admin_users.user_id = auth.uid()
    )
  );
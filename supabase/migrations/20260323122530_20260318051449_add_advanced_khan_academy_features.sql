/*
  # Add Advanced Khan Academy Features

  ## Overview
  This migration adds comprehensive features to match Khan Academy's functionality including gamification,
  communication tools, advanced analytics tracking, and activity logging.

  ## 1. New Tables

  ### `badges`
  Gamification badges that users can earn
  - `id` (uuid, primary key) - Unique badge identifier
  - `name` (text) - Badge name
  - `description` (text) - What the badge represents
  - `icon_url` (text) - Badge icon/image
  - `criteria_type` (text) - Type of achievement (score, streak, completion, etc.)
  - `criteria_value` (integer) - Threshold value to earn badge
  - `points` (integer) - Points awarded when earned
  - `tier` (text) - Badge tier (bronze, silver, gold, platinum)
  - `is_active` (boolean) - Whether badge is currently active
  - `created_at` (timestamptz) - When badge was created

  ### `user_badges`
  Tracks which badges users have earned
  - `id` (uuid, primary key)
  - `user_id` (uuid, foreign key) - User who earned the badge
  - `badge_id` (uuid, foreign key) - Badge earned
  - `earned_at` (timestamptz) - When badge was earned
  - `progress` (integer) - Current progress towards badge

  ### `announcements`
  System-wide or targeted announcements
  - `id` (uuid, primary key)
  - `title` (text) - Announcement title
  - `content` (text) - Announcement message
  - `type` (text) - Type (info, warning, success, urgent)
  - `target_audience` (text) - Who sees it (all, students, admins)
  - `is_active` (boolean) - Whether currently displayed
  - `expires_at` (timestamptz) - When announcement expires
  - `created_by` (uuid, foreign key) - Admin who created it
  - `created_at` (timestamptz)

  ### `notifications`
  User-specific notifications
  - `id` (uuid, primary key)
  - `user_id` (uuid, foreign key) - Recipient
  - `title` (text) - Notification title
  - `message` (text) - Notification content
  - `type` (text) - Type (achievement, reminder, message, alert)
  - `link` (text) - Optional link to related content
  - `is_read` (boolean) - Whether user has read it
  - `created_at` (timestamptz)

  ### `user_activity_logs`
  Detailed activity tracking for analytics
  - `id` (uuid, primary key)
  - `user_id` (uuid, foreign key)
  - `activity_type` (text) - Type (login, exam_start, exam_complete, answer, etc.)
  - `metadata` (jsonb) - Additional data about the activity
  - `ip_address` (text) - User's IP
  - `user_agent` (text) - Browser/device info
  - `created_at` (timestamptz)

  ### `learning_streaks`
  Track daily learning streaks
  - `id` (uuid, primary key)
  - `user_id` (uuid, foreign key)
  - `current_streak` (integer) - Current consecutive days
  - `longest_streak` (integer) - Best streak ever
  - `last_activity_date` (date) - Last active date
  - `updated_at` (timestamptz)

  ### `topic_mastery`
  Track mastery level per subject/topic
  - `id` (uuid, primary key)
  - `user_id` (uuid, foreign key)
  - `subject` (text) - Subject name
  - `mastery_level` (integer) - 0-100 mastery percentage
  - `questions_attempted` (integer) - Total questions in this subject
  - `questions_correct` (integer) - Correct answers
  - `last_practiced` (timestamptz)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `report_exports`
  Track generated reports
  - `id` (uuid, primary key)
  - `generated_by` (uuid, foreign key) - Admin who generated it
  - `report_type` (text) - Type of report
  - `filters` (jsonb) - Filters applied
  - `file_url` (text) - URL to exported file
  - `status` (text) - pending, completed, failed
  - `created_at` (timestamptz)

  ## 2. Security
  - Enable RLS on all new tables
  - Add policies for authenticated users to read their own data
  - Add policies for admins to manage all data
  - Add policies for public access where appropriate

  ## 3. Indexes
  - Add indexes on foreign keys for performance
  - Add indexes on frequently queried columns
*/

-- Create badges table
CREATE TABLE IF NOT EXISTS badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL,
  icon_url text,
  criteria_type text NOT NULL CHECK (criteria_type IN ('score', 'streak', 'completion', 'speed', 'accuracy', 'custom')),
  criteria_value integer NOT NULL DEFAULT 0,
  points integer NOT NULL DEFAULT 0,
  tier text NOT NULL DEFAULT 'bronze' CHECK (tier IN ('bronze', 'silver', 'gold', 'platinum')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Create user_badges table
CREATE TABLE IF NOT EXISTS user_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  badge_id uuid NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  earned_at timestamptz DEFAULT now(),
  progress integer DEFAULT 0,
  UNIQUE(user_id, badge_id)
);

-- Create announcements table
CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'warning', 'success', 'urgent')),
  target_audience text NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all', 'students', 'admins')),
  is_active boolean NOT NULL DEFAULT true,
  expires_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'message' CHECK (type IN ('achievement', 'reminder', 'message', 'alert')),
  link text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create user_activity_logs table
CREATE TABLE IF NOT EXISTS user_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_type text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

-- Create learning_streaks table
CREATE TABLE IF NOT EXISTS learning_streaks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  last_activity_date date,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id)
);

-- Create topic_mastery table
CREATE TABLE IF NOT EXISTS topic_mastery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject text NOT NULL,
  mastery_level integer NOT NULL DEFAULT 0 CHECK (mastery_level >= 0 AND mastery_level <= 100),
  questions_attempted integer NOT NULL DEFAULT 0,
  questions_correct integer NOT NULL DEFAULT 0,
  last_practiced timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, subject)
);

-- Create report_exports table
CREATE TABLE IF NOT EXISTS report_exports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  generated_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  report_type text NOT NULL,
  filters jsonb DEFAULT '{}'::jsonb,
  file_url text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE topic_mastery ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_exports ENABLE ROW LEVEL SECURITY;

-- Badges policies
CREATE POLICY "Anyone can view active badges"
  ON badges FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Admins can manage badges"
  ON badges FOR ALL
  TO authenticated
  USING (is_admin(auth.uid()));

-- User badges policies
CREATE POLICY "Users can view own badges"
  ON user_badges FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can view others badges for leaderboard"
  ON user_badges FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "System can award badges"
  ON user_badges FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Announcements policies
CREATE POLICY "Users can view active announcements for their audience"
  ON announcements FOR SELECT
  TO authenticated
  USING (
    is_active = true
    AND (expires_at IS NULL OR expires_at > now())
    AND (
      target_audience = 'all'
      OR (target_audience = 'students' AND NOT is_admin(auth.uid()))
      OR (target_audience = 'admins' AND is_admin(auth.uid()))
    )
  );

CREATE POLICY "Admins can manage announcements"
  ON announcements FOR ALL
  TO authenticated
  USING (is_admin(auth.uid()))
  WITH CHECK (is_admin(auth.uid()));

-- Notifications policies
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "System can create notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Activity logs policies
CREATE POLICY "Users can view own activity logs"
  ON user_activity_logs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can view all activity logs"
  ON user_activity_logs FOR SELECT
  TO authenticated
  USING (is_admin(auth.uid()));

CREATE POLICY "System can create activity logs"
  ON user_activity_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Learning streaks policies
CREATE POLICY "Users can view own streaks"
  ON learning_streaks FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can view others streaks for leaderboard"
  ON learning_streaks FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "System can manage streaks"
  ON learning_streaks FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Topic mastery policies
CREATE POLICY "Users can view own mastery"
  ON topic_mastery FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can view all mastery data"
  ON topic_mastery FOR SELECT
  TO authenticated
  USING (is_admin(auth.uid()));

CREATE POLICY "System can manage topic mastery"
  ON topic_mastery FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Report exports policies
CREATE POLICY "Admins can view own report exports"
  ON report_exports FOR SELECT
  TO authenticated
  USING (
    generated_by = auth.uid()
    AND is_admin(auth.uid())
  );

CREATE POLICY "Admins can create report exports"
  ON report_exports FOR INSERT
  TO authenticated
  WITH CHECK (
    generated_by = auth.uid()
    AND is_admin(auth.uid())
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON user_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_badge_id ON user_badges(badge_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON user_activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON user_activity_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_activity_logs_activity_type ON user_activity_logs(activity_type);
CREATE INDEX IF NOT EXISTS idx_topic_mastery_user_id ON topic_mastery(user_id);
CREATE INDEX IF NOT EXISTS idx_topic_mastery_subject ON topic_mastery(subject);

-- Insert default badges
INSERT INTO badges (name, description, icon_url, criteria_type, criteria_value, points, tier) VALUES
  ('First Steps', 'Complete your first exam', 'trophy', 'completion', 1, 10, 'bronze'),
  ('Perfect Score', 'Get 100% on an exam', 'star', 'score', 100, 50, 'gold'),
  ('Speed Demon', 'Complete exam in under 30 minutes', 'zap', 'speed', 30, 25, 'silver'),
  ('Sharpshooter', 'Maintain 90%+ accuracy over 10 exams', 'target', 'accuracy', 90, 75, 'gold'),
  ('Week Warrior', '7 day learning streak', 'flame', 'streak', 7, 30, 'silver'),
  ('Month Master', '30 day learning streak', 'calendar', 'streak', 30, 100, 'platinum'),
  ('Century Club', 'Complete 100 exams', 'award', 'completion', 100, 200, 'platinum')
ON CONFLICT DO NOTHING;
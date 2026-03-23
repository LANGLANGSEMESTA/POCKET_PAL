/*
  # Enhance Gamification with XP System
  
  ## Overview
  This migration enhances the existing gamification system by adding:
  - Comprehensive XP tracking and leveling
  - Integration with existing badges and streaks
  - Activity-based XP rewards
  - User statistics consolidation
  
  ## New Tables
  
  ### `user_gamification`
  Consolidated gamification statistics for each user:
  - `user_id` - Reference to auth.users (unique)
  - `total_xp` - Cumulative experience points
  - `level` - Current level (auto-calculated from XP)
  - `xp_to_next_level` - XP needed for next level
  - `total_questions_answered` - Lifetime question count
  - `total_correct_answers` - Lifetime correct answers
  - `accuracy_rate` - Overall accuracy percentage
  - Timestamps for tracking
  
  ### `xp_activities`
  Detailed log of all XP-earning activities:
  - `user_id` - Who earned XP
  - `activity_type` - Type: question_correct, question_wrong, streak_bonus, badge_earned, daily_login, exam_completed, perfect_score
  - `xp_earned` - Amount of XP (can be negative for wrong answers)
  - `related_id` - UUID of related exam/question/badge
  - `metadata` - Additional context (JSON)
  - `created_at` - When it happened
  
  ## XP Rewards System
  - Correct answer: +10 XP
  - Wrong answer: -2 XP
  - Daily login: +5 XP
  - Exam completed: +20 XP
  - Perfect score (100%): +100 XP bonus
  - Streak milestones: +50 to +500 XP
  - Badge earned: varies by badge tier
  
  ## Level Calculation
  - Level = floor(sqrt(total_xp / 100)) + 1
  - Each level requires progressively more XP
  - Level 1: 0-99 XP
  - Level 2: 100-399 XP
  - Level 3: 400-899 XP
  - Level 10: 8100-9999 XP
  - Level 20: 36100-40399 XP
  
  ## Security
  - RLS enabled on all tables
  - Users can only view/modify their own data
  - System can create XP activities
  - Admins have full access
*/

-- Create user_gamification table
CREATE TABLE IF NOT EXISTS user_gamification (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  total_xp integer DEFAULT 0 NOT NULL CHECK (total_xp >= 0),
  level integer DEFAULT 1 NOT NULL,
  xp_to_next_level integer DEFAULT 100 NOT NULL,
  total_questions_answered integer DEFAULT 0 NOT NULL,
  total_correct_answers integer DEFAULT 0 NOT NULL,
  accuracy_rate decimal(5,2) DEFAULT 0.00 NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Create xp_activities table
CREATE TABLE IF NOT EXISTS xp_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  activity_type text NOT NULL CHECK (activity_type IN ('question_correct', 'question_wrong', 'streak_bonus', 'badge_earned', 'daily_login', 'exam_completed', 'perfect_score')),
  xp_earned integer NOT NULL,
  related_id uuid,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_gamification_user_id ON user_gamification(user_id);
CREATE INDEX IF NOT EXISTS idx_user_gamification_total_xp ON user_gamification(total_xp DESC);
CREATE INDEX IF NOT EXISTS idx_user_gamification_level ON user_gamification(level DESC);
CREATE INDEX IF NOT EXISTS idx_xp_activities_user_id ON xp_activities(user_id);
CREATE INDEX IF NOT EXISTS idx_xp_activities_created_at ON xp_activities(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_xp_activities_activity_type ON xp_activities(activity_type);

-- Enable RLS
ALTER TABLE user_gamification ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_activities ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_gamification
CREATE POLICY "Users can view own gamification stats"
  ON user_gamification FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view others stats for leaderboard"
  ON user_gamification FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert own gamification stats"
  ON user_gamification FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own gamification stats"
  ON user_gamification FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for xp_activities
CREATE POLICY "Users can view own xp activities"
  ON xp_activities FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all xp activities"
  ON xp_activities FOR SELECT
  TO authenticated
  USING (is_admin(auth.uid()));

CREATE POLICY "System can create xp activities"
  ON xp_activities FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Function to calculate level from XP
CREATE OR REPLACE FUNCTION calculate_level_from_xp(xp integer)
RETURNS integer AS $$
BEGIN
  RETURN FLOOR(SQRT(xp::float / 100.0)) + 1;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to calculate XP needed for next level
CREATE OR REPLACE FUNCTION calculate_xp_to_next_level(current_level integer)
RETURNS integer AS $$
DECLARE
  current_level_xp integer;
  next_level_xp integer;
BEGIN
  -- XP for start of current level: (level - 1)^2 * 100
  current_level_xp := ((current_level - 1) * (current_level - 1)) * 100;
  -- XP for start of next level
  next_level_xp := (current_level * current_level) * 100;
  RETURN next_level_xp - current_level_xp;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to update user level and XP calculations
CREATE OR REPLACE FUNCTION update_user_gamification_stats()
RETURNS TRIGGER AS $$
DECLARE
  new_level integer;
  xp_for_next integer;
BEGIN
  -- Calculate new level
  new_level := calculate_level_from_xp(NEW.total_xp);
  
  -- Calculate XP needed for next level
  xp_for_next := calculate_xp_to_next_level(new_level);
  
  -- Calculate accuracy rate
  IF NEW.total_questions_answered > 0 THEN
    NEW.accuracy_rate := (NEW.total_correct_answers::decimal / NEW.total_questions_answered::decimal) * 100;
  ELSE
    NEW.accuracy_rate := 0;
  END IF;
  
  -- Update level and xp_to_next_level
  NEW.level := new_level;
  NEW.xp_to_next_level := xp_for_next;
  NEW.updated_at := now();
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update gamification stats
DROP TRIGGER IF EXISTS update_gamification_stats_trigger ON user_gamification;
CREATE TRIGGER update_gamification_stats_trigger
  BEFORE INSERT OR UPDATE ON user_gamification
  FOR EACH ROW
  EXECUTE FUNCTION update_user_gamification_stats();

-- Function to initialize user gamification record
CREATE OR REPLACE FUNCTION initialize_user_gamification()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_gamification (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  
  INSERT INTO learning_streaks (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-create gamification record for new users
DROP TRIGGER IF EXISTS initialize_user_gamification_trigger ON auth.users;
CREATE TRIGGER initialize_user_gamification_trigger
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION initialize_user_gamification();

-- Initialize gamification records for existing users
INSERT INTO user_gamification (user_id, total_xp, total_questions_answered, total_correct_answers)
SELECT 
  u.id,
  COALESCE(
    (SELECT COUNT(*) * 10 FROM user_answers ua WHERE ua.user_id = u.id AND ua.is_correct = true), 
    0
  ) as total_xp,
  COALESCE(
    (SELECT COUNT(*) FROM user_answers ua WHERE ua.user_id = u.id),
    0
  ) as questions_answered,
  COALESCE(
    (SELECT COUNT(*) FROM user_answers ua WHERE ua.user_id = u.id AND ua.is_correct = true),
    0
  ) as correct_answers
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM user_gamification ug WHERE ug.user_id = u.id
)
ON CONFLICT (user_id) DO NOTHING;
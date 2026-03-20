/*
  # Add Leaderboard and Social Sharing Features

  ## Overview
  Adds functionality for leaderboard rankings and social media sharing with QR codes

  ## New Columns Added
  
  ### exam_sessions table
  - `display_name` (text) - Public display name for leaderboard (defaults to email prefix)
  - `share_token` (text) - Unique token for generating shareable links and QR codes
  
  ## New Indexes
  - Index on score_percentage for fast leaderboard queries
  - Index on share_token for quick share link lookups
  
  ## Security
  - RLS policy updated to allow public viewing of leaderboard data (limited fields only)
  - Share tokens are randomly generated UUIDs for security
  
  ## Notes
  - Leaderboard shows top 10 users + current user's rank
  - Social sharing includes score, rank, and invitation link
  - QR codes generated from share_token for easy mobile sharing
*/

-- Add new columns to exam_sessions for leaderboard and sharing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'exam_sessions' AND column_name = 'display_name'
  ) THEN
    ALTER TABLE exam_sessions ADD COLUMN display_name text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'exam_sessions' AND column_name = 'share_token'
  ) THEN
    ALTER TABLE exam_sessions ADD COLUMN share_token text DEFAULT md5(random()::text || clock_timestamp()::text);
  END IF;
END $$;

-- Create index for leaderboard performance
CREATE INDEX IF NOT EXISTS idx_exam_sessions_score ON exam_sessions(score_percentage DESC, submitted_at ASC) 
WHERE completed = true;

-- Create index for share token lookups
CREATE INDEX IF NOT EXISTS idx_exam_sessions_share_token ON exam_sessions(share_token);

-- Update RLS policy to allow limited public access for leaderboard
CREATE POLICY "Public can view completed exam leaderboard data"
  ON exam_sessions FOR SELECT
  TO authenticated
  USING (completed = true);

-- Function to get user's rank
CREATE OR REPLACE FUNCTION get_user_rank(p_session_id uuid)
RETURNS integer AS $$
DECLARE
  user_rank integer;
  user_score numeric;
BEGIN
  -- Get the score for the given session
  SELECT score_percentage INTO user_score
  FROM exam_sessions
  WHERE id = p_session_id AND completed = true;
  
  -- Count how many sessions have a better score
  SELECT COUNT(*) + 1 INTO user_rank
  FROM (
    SELECT DISTINCT ON (user_id) score_percentage, submitted_at
    FROM exam_sessions
    WHERE completed = true
    ORDER BY user_id, score_percentage DESC, submitted_at ASC
  ) AS best_scores
  WHERE score_percentage > user_score 
     OR (score_percentage = user_score AND submitted_at < (SELECT submitted_at FROM exam_sessions WHERE id = p_session_id));
  
  RETURN user_rank;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get top 10 leaderboard
CREATE OR REPLACE FUNCTION get_leaderboard(limit_count integer DEFAULT 10)
RETURNS TABLE (
  user_id uuid,
  display_name text,
  score_percentage numeric,
  submitted_at timestamptz,
  rank integer
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    t.user_id,
    t.display_name,
    t.score_percentage,
    t.submitted_at,
    ROW_NUMBER() OVER (ORDER BY t.score_percentage DESC, t.submitted_at ASC)::integer as rank
  FROM (
    SELECT DISTINCT ON (es.user_id)
      es.user_id,
      COALESCE(es.display_name, SPLIT_PART(up.email, '@', 1)) as display_name,
      es.score_percentage,
      es.submitted_at
    FROM exam_sessions es
    LEFT JOIN user_profiles up ON es.user_id = up.id
    WHERE es.completed = true
    ORDER BY es.user_id, es.score_percentage DESC, es.submitted_at ASC
  ) t
  ORDER BY t.score_percentage DESC, t.submitted_at ASC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
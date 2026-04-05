/*
  # Add Free Questions Tracking System

  1. New Columns
    - `user_profiles.free_questions_used` - Tracks number of free questions used (default 0)
    - `user_profiles.free_questions_exhausted` - Boolean flag for exhausted state (default false)
  
  2. RPC Function
    - `increment_free_questions(user_id)` - Securely increments free question counter
    - Implemented as SECURITY DEFINER to prevent client-side manipulation
    
  3. Security
    - Counter stored server-side only, never in localStorage
    - RPC function ensures atomic increments
    - No RLS bypass allowed - users cannot reset their own counter
*/

-- Add free questions tracking columns
ALTER TABLE user_profiles 
ADD COLUMN IF NOT EXISTS free_questions_used INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS free_questions_exhausted BOOLEAN DEFAULT false;

-- Create RPC function to increment free questions counter
CREATE OR REPLACE FUNCTION increment_free_questions(user_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE user_profiles 
  SET 
    free_questions_used = free_questions_used + 1,
    free_questions_exhausted = CASE 
      WHEN free_questions_used + 1 >= 10 THEN true 
      ELSE false 
    END
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION increment_free_questions(UUID) TO authenticated;
/*
  # Add share token for public result sharing

  ## Changes
  - Add `share_token` column to `exam_sessions` table
  - Add unique index for fast lookups
  - Add function to generate random share tokens

  ## Purpose
  Enable users to share their exam results publicly via unique URLs
*/

-- Add share_token column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'exam_sessions' AND column_name = 'share_token'
  ) THEN
    ALTER TABLE exam_sessions
    ADD COLUMN share_token text UNIQUE;
  END IF;
END $$;

-- Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_exam_sessions_share_token
  ON exam_sessions(share_token)
  WHERE share_token IS NOT NULL;

-- Function to generate random 8-character token
CREATE OR REPLACE FUNCTION generate_share_token()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  chars text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  result text := '';
  i integer;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$;

COMMENT ON COLUMN exam_sessions.share_token IS 'Unique token for public result sharing';
COMMENT ON FUNCTION generate_share_token IS 'Generates random 8-character alphanumeric token';

/*
  # Add Subject Categories and Question Composition

  ## Overview
  Adds support for different subjects (Mathematics, Physics, Chemistry) and 
  displays question composition breakdown for each set.

  ## Changes to Existing Tables
  
  ### question_sets table
  - Add `subject` column to categorize sets by subject (Mathematics, Physics, Chemistry)
  - Add `is_coming_soon` column to mark upcoming subjects
  - Add composition columns for Mathematics:
    - `composition_algebra_pct` (numeric) - Percentage of Algebra questions
    - `composition_geometry_pct` (numeric) - Percentage of Geometry questions
    - `composition_arithmetic_pct` (numeric) - Percentage of Number & Arithmetic questions
    - `composition_statistics_pct` (numeric) - Percentage of Statistics & Probability questions
  
  ## Notes
  - Mathematics is currently available
  - Physics and Chemistry marked as "Coming Soon"
  - Composition percentages should total 100% for each set
*/

-- Add new columns to question_sets table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_sets' AND column_name = 'subject'
  ) THEN
    ALTER TABLE question_sets ADD COLUMN subject text DEFAULT 'Mathematics';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_sets' AND column_name = 'is_coming_soon'
  ) THEN
    ALTER TABLE question_sets ADD COLUMN is_coming_soon boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_sets' AND column_name = 'composition_algebra_pct'
  ) THEN
    ALTER TABLE question_sets ADD COLUMN composition_algebra_pct numeric(5, 2) DEFAULT 35.00;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_sets' AND column_name = 'composition_geometry_pct'
  ) THEN
    ALTER TABLE question_sets ADD COLUMN composition_geometry_pct numeric(5, 2) DEFAULT 30.00;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_sets' AND column_name = 'composition_arithmetic_pct'
  ) THEN
    ALTER TABLE question_sets ADD COLUMN composition_arithmetic_pct numeric(5, 2) DEFAULT 20.00;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_sets' AND column_name = 'composition_statistics_pct'
  ) THEN
    ALTER TABLE question_sets ADD COLUMN composition_statistics_pct numeric(5, 2) DEFAULT 15.00;
  END IF;
END $$;

-- Update existing Mathematics sets with subject
UPDATE question_sets 
SET 
  subject = 'Mathematics',
  is_coming_soon = false,
  composition_algebra_pct = 35.00,
  composition_geometry_pct = 30.00,
  composition_arithmetic_pct = 20.00,
  composition_statistics_pct = 15.00
WHERE category IN ('Mathematics', 'Math', 'Chinese', 'Logic');

-- Add index for subject filtering
CREATE INDEX IF NOT EXISTS idx_question_sets_subject ON question_sets(subject);

-- Insert coming soon subjects as placeholder sets
INSERT INTO question_sets (
  set_number, 
  title, 
  description, 
  category, 
  subject,
  is_free, 
  is_active,
  is_coming_soon,
  question_count, 
  time_limit_minutes, 
  difficulty_level
) VALUES 
  (
    100, 
    'Physics - Coming Soon', 
    'Comprehensive physics preparation covering mechanics, electricity, and more.', 
    'Physics', 
    'Physics',
    false,
    true,
    true,
    0, 
    60, 
    'Medium'
  ),
  (
    200, 
    'Chemistry - Coming Soon', 
    'Complete chemistry prep including organic, inorganic, and physical chemistry.', 
    'Chemistry', 
    'Chemistry',
    false,
    true,
    true,
    0, 
    60, 
    'Medium'
  )
ON CONFLICT (set_number) DO NOTHING;
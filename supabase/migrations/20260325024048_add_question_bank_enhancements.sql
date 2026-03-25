/*
  # Question Bank Enhancements for High-Volume Upload System
  
  1. New Columns
    - `external_id` (text) - External identifier like "CSCA-MATH-0001" for bulk imports
    - `main_category` (text) - Top-level category for organization
    - `sub_topic` (text) - Specific sub-topic within category
    - `question_zh` (text) - Chinese question text (LaTeX-safe)
    - `question_py` (text) - Pinyin question text
    - `question_en` (text) - English question text
    - `options` (jsonb) - Answer options as {"A": "...", "B": "...", "C": "...", "D": "..."}
    - `answer` (text) - Single letter answer A/B/C/D
    - `explanation_en` (text) - English explanation
    - `typography_config` (jsonb) - LaTeX rendering configuration
    
  2. Indexes
    - Add index on external_id for fast bulk lookups
    - Add index on main_category and sub_topic for filtering
    
  3. Constraints
    - Ensure external_id is unique when provided
    - Validate answer is one of A/B/C/D
    
  4. Security
    - Maintain existing RLS policies
    - Admin-only access for bulk operations
*/

-- Add new columns for Question Bank Manager
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_bank' AND column_name = 'external_id'
  ) THEN
    ALTER TABLE question_bank ADD COLUMN external_id text UNIQUE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_bank' AND column_name = 'main_category'
  ) THEN
    ALTER TABLE question_bank ADD COLUMN main_category text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_bank' AND column_name = 'sub_topic'
  ) THEN
    ALTER TABLE question_bank ADD COLUMN sub_topic text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_bank' AND column_name = 'question_zh'
  ) THEN
    ALTER TABLE question_bank ADD COLUMN question_zh text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_bank' AND column_name = 'question_py'
  ) THEN
    ALTER TABLE question_bank ADD COLUMN question_py text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_bank' AND column_name = 'question_en'
  ) THEN
    ALTER TABLE question_bank ADD COLUMN question_en text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_bank' AND column_name = 'options'
  ) THEN
    ALTER TABLE question_bank ADD COLUMN options jsonb DEFAULT '{}'::jsonb;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_bank' AND column_name = 'answer'
  ) THEN
    ALTER TABLE question_bank ADD COLUMN answer text CHECK (answer IN ('A', 'B', 'C', 'D'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'question_bank' AND column_name = 'typography_config'
  ) THEN
    ALTER TABLE question_bank ADD COLUMN typography_config jsonb DEFAULT '{}'::jsonb;
  END IF;
END $$;

-- Create indexes for fast filtering and lookup
CREATE INDEX IF NOT EXISTS idx_question_bank_external_id ON question_bank(external_id) WHERE external_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_question_bank_main_category ON question_bank(main_category) WHERE main_category IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_question_bank_sub_topic ON question_bank(sub_topic) WHERE sub_topic IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_question_bank_difficulty ON question_bank(difficulty);
CREATE INDEX IF NOT EXISTS idx_question_bank_is_active ON question_bank(is_active) WHERE is_active = true;

-- Composite index for common filter combinations
CREATE INDEX IF NOT EXISTS idx_question_bank_category_topic ON question_bank(main_category, sub_topic) WHERE is_active = true;

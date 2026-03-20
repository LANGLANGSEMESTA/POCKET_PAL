/*
  # Add Pinyin Support to Answer Options

  ## Overview
  Complete the trilingual support by adding Pinyin columns for all answer options.
  
  ## Current State
  - Questions already have: chinese_text, pinyin_text, english_text ✓
  - Options have: option_x_chinese, option_x_english
  - Explanations have: explanation_chinese, explanation_english

  ## Changes
  Add Pinyin columns for:
  - Option A, B, C, D (option_a_pinyin, option_b_pinyin, etc.)
  - Explanation (explanation_pinyin)
  
  ## User Preferences
  Add language preference settings to user_profiles:
  - preferred_language: which language to display primarily
  - show_pinyin: show pinyin annotations
  - show_english: show English translations
*/

-- Add Pinyin columns for answer options
DO $$
BEGIN
  -- Option A Pinyin
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'questions' AND column_name = 'option_a_pinyin'
  ) THEN
    ALTER TABLE questions ADD COLUMN option_a_pinyin text;
  END IF;

  -- Option B Pinyin
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'questions' AND column_name = 'option_b_pinyin'
  ) THEN
    ALTER TABLE questions ADD COLUMN option_b_pinyin text;
  END IF;

  -- Option C Pinyin
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'questions' AND column_name = 'option_c_pinyin'
  ) THEN
    ALTER TABLE questions ADD COLUMN option_c_pinyin text;
  END IF;

  -- Option D Pinyin
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'questions' AND column_name = 'option_d_pinyin'
  ) THEN
    ALTER TABLE questions ADD COLUMN option_d_pinyin text;
  END IF;

  -- Explanation Pinyin
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'questions' AND column_name = 'explanation_pinyin'
  ) THEN
    ALTER TABLE questions ADD COLUMN explanation_pinyin text;
  END IF;
END $$;

-- Add language preference columns to user_profiles
DO $$
BEGIN
  -- Preferred language setting
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'preferred_language'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN preferred_language text DEFAULT 'all'
      CHECK (preferred_language IN ('mandarin', 'pinyin', 'english', 'all'));
  END IF;

  -- Show pinyin toggle
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'show_pinyin'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN show_pinyin boolean DEFAULT true;
  END IF;

  -- Show English toggle
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'show_english'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN show_english boolean DEFAULT true;
  END IF;

  -- Show Mandarin toggle
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'show_mandarin'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN show_mandarin boolean DEFAULT true;
  END IF;
END $$;

-- Create index for language preference queries
CREATE INDEX IF NOT EXISTS idx_user_profiles_language 
  ON user_profiles(preferred_language);

-- Add helpful comments
COMMENT ON COLUMN questions.chinese_text IS 'Question text in Mandarin Chinese';
COMMENT ON COLUMN questions.pinyin_text IS 'Question text in Pinyin romanization';
COMMENT ON COLUMN questions.english_text IS 'Question text in English';

COMMENT ON COLUMN questions.option_a_chinese IS 'Option A in Mandarin Chinese';
COMMENT ON COLUMN questions.option_a_pinyin IS 'Option A in Pinyin';
COMMENT ON COLUMN questions.option_a_english IS 'Option A in English';

COMMENT ON COLUMN questions.option_b_chinese IS 'Option B in Mandarin Chinese';
COMMENT ON COLUMN questions.option_b_pinyin IS 'Option B in Pinyin';
COMMENT ON COLUMN questions.option_b_english IS 'Option B in English';

COMMENT ON COLUMN questions.option_c_chinese IS 'Option C in Mandarin Chinese';
COMMENT ON COLUMN questions.option_c_pinyin IS 'Option C in Pinyin';
COMMENT ON COLUMN questions.option_c_english IS 'Option C in English';

COMMENT ON COLUMN questions.option_d_chinese IS 'Option D in Mandarin Chinese';
COMMENT ON COLUMN questions.option_d_pinyin IS 'Option D in Pinyin';
COMMENT ON COLUMN questions.option_d_english IS 'Option D in English';

COMMENT ON COLUMN questions.explanation_chinese IS 'Explanation in Mandarin Chinese';
COMMENT ON COLUMN questions.explanation_pinyin IS 'Explanation in Pinyin';
COMMENT ON COLUMN questions.explanation_english IS 'Explanation in English';

COMMENT ON COLUMN user_profiles.preferred_language IS 'Primary language to display: mandarin, pinyin, english, or all (shows all three)';
COMMENT ON COLUMN user_profiles.show_pinyin IS 'Show Pinyin annotations';
COMMENT ON COLUMN user_profiles.show_english IS 'Show English translations';
COMMENT ON COLUMN user_profiles.show_mandarin IS 'Show Mandarin Chinese characters';
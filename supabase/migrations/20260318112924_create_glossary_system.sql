/*
  # Create Trilingual Glossary/Dictionary System

  ## Overview
  This migration creates a comprehensive glossary system for Math, Physics, and Chemistry
  technical terms in Mandarin Chinese, Pinyin, and English. This provides educational
  value for students learning technical subjects in Chinese.

  ## Changes

  ### 1. New Tables

  #### `glossary_terms`
  Main table storing all trilingual glossary terms
  - `id` (uuid, primary key)
  - `subject` (text): 'mathematics', 'physics', 'chemistry'
  - `category` (text): subcategory within subject (e.g., 'algebra', 'mechanics')
  - `term_chinese` (text): Term in Mandarin Chinese
  - `term_pinyin` (text): Pinyin romanization with tone marks
  - `term_english` (text): English translation
  - `definition_chinese` (text): Definition in Chinese
  - `definition_pinyin` (text): Definition in Pinyin
  - `definition_english` (text): Definition in English
  - `example_chinese` (text, optional): Example usage in Chinese
  - `example_pinyin` (text, optional): Example in Pinyin
  - `example_english` (text, optional): Example in English
  - `difficulty_level` (text): 'basic', 'intermediate', 'advanced'
  - `usage_count` (integer): Track how often term is viewed
  - `is_active` (boolean): For admin to enable/disable terms
  - `created_at` (timestamp)
  - `updated_at` (timestamp)

  #### `user_glossary_favorites`
  Track user's favorite/bookmarked terms
  - `id` (uuid, primary key)
  - `user_id` (uuid, foreign key to auth.users)
  - `term_id` (uuid, foreign key to glossary_terms)
  - `created_at` (timestamp)

  #### `glossary_search_history`
  Track search history for analytics
  - `id` (uuid, primary key)
  - `user_id` (uuid, foreign key to auth.users)
  - `search_query` (text)
  - `subject_filter` (text, optional)
  - `results_count` (integer)
  - `created_at` (timestamp)

  ### 2. Security
  - Enable RLS on all tables
  - Users can read all active glossary terms
  - Users can manage their own favorites
  - Only admins can create/update/delete glossary terms
  - Search history is private to each user

  ### 3. Indexes
  - Full-text search indexes on Chinese, Pinyin, and English terms
  - Subject and category indexes for filtering
  - User favorites lookup indexes

  ## Benefits
  - Comprehensive trilingual technical vocabulary
  - Searchable by any language
  - Categorized by subject and difficulty
  - User can bookmark favorite terms
  - Track popular terms for content improvement
*/

-- Create glossary_terms table
CREATE TABLE IF NOT EXISTS glossary_terms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL CHECK (subject IN ('mathematics', 'physics', 'chemistry')),
  category text NOT NULL,
  term_chinese text NOT NULL,
  term_pinyin text NOT NULL,
  term_english text NOT NULL,
  definition_chinese text NOT NULL,
  definition_pinyin text,
  definition_english text NOT NULL,
  example_chinese text,
  example_pinyin text,
  example_english text,
  difficulty_level text DEFAULT 'intermediate' CHECK (difficulty_level IN ('basic', 'intermediate', 'advanced')),
  usage_count integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create user_glossary_favorites table
CREATE TABLE IF NOT EXISTS user_glossary_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  term_id uuid REFERENCES glossary_terms(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, term_id)
);

-- Create glossary_search_history table
CREATE TABLE IF NOT EXISTS glossary_search_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  search_query text NOT NULL,
  subject_filter text,
  results_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE glossary_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_glossary_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE glossary_search_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for glossary_terms
CREATE POLICY "Anyone can view active glossary terms"
  ON glossary_terms FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Admins can insert glossary terms"
  ON glossary_terms FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can update glossary terms"
  ON glossary_terms FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can delete glossary terms"
  ON glossary_terms FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.user_id = auth.uid()
    )
  );

-- RLS Policies for user_glossary_favorites
CREATE POLICY "Users can view own favorites"
  ON user_glossary_favorites FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can add own favorites"
  ON user_glossary_favorites FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own favorites"
  ON user_glossary_favorites FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for glossary_search_history
CREATE POLICY "Users can view own search history"
  ON glossary_search_history FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own search history"
  ON glossary_search_history FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_glossary_terms_subject 
  ON glossary_terms(subject);

CREATE INDEX IF NOT EXISTS idx_glossary_terms_category 
  ON glossary_terms(category);

CREATE INDEX IF NOT EXISTS idx_glossary_terms_difficulty 
  ON glossary_terms(difficulty_level);

CREATE INDEX IF NOT EXISTS idx_glossary_terms_active 
  ON glossary_terms(is_active);

CREATE INDEX IF NOT EXISTS idx_glossary_terms_chinese 
  ON glossary_terms USING gin(to_tsvector('simple', term_chinese));

CREATE INDEX IF NOT EXISTS idx_glossary_terms_pinyin 
  ON glossary_terms USING gin(to_tsvector('simple', term_pinyin));

CREATE INDEX IF NOT EXISTS idx_glossary_terms_english 
  ON glossary_terms USING gin(to_tsvector('simple', term_english));

CREATE INDEX IF NOT EXISTS idx_user_favorites_user_id 
  ON user_glossary_favorites(user_id);

CREATE INDEX IF NOT EXISTS idx_user_favorites_term_id 
  ON user_glossary_favorites(term_id);

CREATE INDEX IF NOT EXISTS idx_search_history_user_id 
  ON glossary_search_history(user_id);

-- Function to update usage count
CREATE OR REPLACE FUNCTION increment_term_usage(term_id_param uuid)
RETURNS void AS $$
BEGIN
  UPDATE glossary_terms
  SET usage_count = usage_count + 1
  WHERE id = term_id_param;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_glossary_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at
CREATE TRIGGER glossary_terms_updated_at
  BEFORE UPDATE ON glossary_terms
  FOR EACH ROW
  EXECUTE FUNCTION update_glossary_updated_at();

-- Add helpful comments
COMMENT ON TABLE glossary_terms IS 'Trilingual glossary for Math, Physics, Chemistry technical terms';
COMMENT ON TABLE user_glossary_favorites IS 'User bookmarked glossary terms';
COMMENT ON TABLE glossary_search_history IS 'Track user glossary searches for analytics';

COMMENT ON COLUMN glossary_terms.subject IS 'Subject area: mathematics, physics, or chemistry';
COMMENT ON COLUMN glossary_terms.category IS 'Subcategory within subject (e.g., algebra, mechanics)';
COMMENT ON COLUMN glossary_terms.difficulty_level IS 'Difficulty: basic, intermediate, or advanced';
COMMENT ON COLUMN glossary_terms.usage_count IS 'Number of times term has been viewed';
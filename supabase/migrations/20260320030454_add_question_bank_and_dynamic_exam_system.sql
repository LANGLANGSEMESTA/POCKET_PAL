/*
  # Question Bank & Dynamic Exam Generation System

  ## Overview
  This migration implements a sophisticated question bank system that allows:
  - Bulk upload of questions by category/topic
  - Dynamic exam generation with predefined composition rules
  - Each user gets randomized questions from the bank
  - Zero manual admin intervention needed

  ## 1. New Tables

  ### `question_bank`
  Central repository for all questions across all subjects
  - `id` (uuid, primary key)
  - `subject` (text) - Mathematics, Physics, Chemistry, etc.
  - `category` (text) - Algebra, Calculus, Geometry, etc.
  - `subcategory` (text) - Optional subcategory
  - `difficulty` (text) - Easy, Medium, Hard
  - `chinese_text` (text) - Question in Chinese
  - `pinyin_text` (text) - Pinyin version
  - `english_text` (text) - English translation
  - `option_a_chinese` through `option_d_chinese` - Answer options
  - `option_a_pinyin` through `option_d_pinyin` - Pinyin for options
  - `option_a_english` through `option_d_english` - English options
  - `correct_answer` (text) - A, B, C, or D
  - `explanation_chinese` (text) - Explanation in Chinese
  - `explanation_english` (text) - English explanation
  - `image_url` (text) - Optional image
  - `tags` (text[]) - Searchable tags
  - `difficulty_score` (numeric) - 1-10 score for fine-grained difficulty
  - `times_used` (integer) - Track usage frequency
  - `avg_correct_rate` (numeric) - Success rate analytics
  - `is_active` (boolean) - Enable/disable questions
  - `created_by` (uuid) - Admin who created it
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `exam_composition_rules`
  Defines how exams should be composed from question bank
  - `id` (uuid, primary key)
  - `subject` (text) - Mathematics, Physics, etc.
  - `exam_type` (text) - Practice, Mock, Final, etc.
  - `composition_rules` (jsonb) - Detailed rules per category
  - `total_questions` (integer) - Total questions per exam
  - `time_limit_minutes` (integer) - Time limit
  - `is_active` (boolean)
  - `created_at` (timestamptz)

  ### `generated_exams`
  Tracks dynamically generated exams for each user
  - `id` (uuid, primary key)
  - `user_id` (uuid) - Student who got this exam
  - `set_id` (uuid) - Reference to question_set (purchased package)
  - `subject` (text) - Subject of exam
  - `exam_type` (text) - Type of exam
  - `question_ids` (uuid[]) - Array of question IDs from question_bank
  - `composition_snapshot` (jsonb) - Snapshot of composition at generation time
  - `generated_at` (timestamptz)
  - `expires_at` (timestamptz) - Optional expiry
  - `is_completed` (boolean)
  - `score` (numeric) - Final score if completed

  ## 2. Indexes
  Fast category/difficulty/subject lookups for efficient random selection

  ## 3. Security (RLS)
  - Admins: Full CRUD on question_bank
  - Users: Read-only access to questions in their generated exams
  - Auto-generation triggered on purchase

  ## 4. Functions
  - `generate_random_exam()` - Core function to generate randomized exams
  - `get_exam_questions()` - Retrieve questions for a generated exam

  ## 5. Sample Data
  Mathematics composition rules for CSCA (48 questions):
  - Algebra dan Fungsi: 17 soal (35%)
  - Kalkulus: 14 soal (30%)
  - Geometri dan Vektor: 10 soal (20%)
  - Probabilitas dan Statistika: 7 soal (15%)
*/

-- ============================================================================
-- TABLE: question_bank
-- ============================================================================
CREATE TABLE IF NOT EXISTS question_bank (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL,
  category text NOT NULL,
  subcategory text,
  difficulty text DEFAULT 'Medium' CHECK (difficulty IN ('Easy', 'Medium', 'Hard', 'Expert')),
  
  -- Question content
  chinese_text text NOT NULL,
  pinyin_text text,
  english_text text,
  
  -- Answer options (Chinese)
  option_a_chinese text NOT NULL,
  option_b_chinese text NOT NULL,
  option_c_chinese text NOT NULL,
  option_d_chinese text NOT NULL,
  
  -- Answer options (Pinyin)
  option_a_pinyin text,
  option_b_pinyin text,
  option_c_pinyin text,
  option_d_pinyin text,
  
  -- Answer options (English)
  option_a_english text,
  option_b_english text,
  option_c_english text,
  option_d_english text,
  
  -- Correct answer and explanation
  correct_answer text NOT NULL CHECK (correct_answer IN ('A', 'B', 'C', 'D')),
  explanation_chinese text,
  explanation_english text,
  
  -- Media and metadata
  image_url text,
  tags text[] DEFAULT '{}',
  difficulty_score numeric(3,1) DEFAULT 5.0 CHECK (difficulty_score BETWEEN 1.0 AND 10.0),
  
  -- Analytics
  times_used integer DEFAULT 0,
  avg_correct_rate numeric(5,2) DEFAULT 0.0,
  
  -- Status
  is_active boolean DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE question_bank ENABLE ROW LEVEL SECURITY;

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_qbank_subject_category 
  ON question_bank(subject, category) WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_qbank_difficulty 
  ON question_bank(difficulty) WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_qbank_subject_difficulty 
  ON question_bank(subject, difficulty) WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_qbank_tags 
  ON question_bank USING gin(tags);

CREATE INDEX IF NOT EXISTS idx_qbank_analytics 
  ON question_bank(times_used, avg_correct_rate);

-- ============================================================================
-- TABLE: exam_composition_rules
-- ============================================================================
CREATE TABLE IF NOT EXISTS exam_composition_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL,
  exam_type text DEFAULT 'Standard',
  composition_rules jsonb NOT NULL,
  total_questions integer NOT NULL,
  time_limit_minutes integer DEFAULT 60,
  passing_score numeric(5,2) DEFAULT 70.0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  
  UNIQUE(subject, exam_type)
);

ALTER TABLE exam_composition_rules ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_composition_subject 
  ON exam_composition_rules(subject) WHERE is_active = true;

-- ============================================================================
-- TABLE: generated_exams
-- ============================================================================
CREATE TABLE IF NOT EXISTS generated_exams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  set_id uuid REFERENCES question_sets(id) ON DELETE CASCADE,
  subject text NOT NULL,
  exam_type text NOT NULL,
  question_ids uuid[] NOT NULL,
  composition_snapshot jsonb NOT NULL,
  generated_at timestamptz DEFAULT now(),
  expires_at timestamptz,
  is_completed boolean DEFAULT false,
  score numeric(5,2),
  completed_at timestamptz,
  
  UNIQUE(user_id, set_id)
);

ALTER TABLE generated_exams ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_generated_exams_user 
  ON generated_exams(user_id, is_completed);

CREATE INDEX IF NOT EXISTS idx_generated_exams_set 
  ON generated_exams(set_id);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

-- Question Bank Policies
CREATE POLICY "Admins can manage question bank"
  ON question_bank FOR ALL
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

CREATE POLICY "Users can view active questions in their exams"
  ON question_bank FOR SELECT
  TO authenticated
  USING (
    is_active = true 
    AND id = ANY(
      SELECT unnest(question_ids) 
      FROM generated_exams 
      WHERE user_id = auth.uid()
    )
  );

-- Composition Rules Policies
CREATE POLICY "Admins can manage composition rules"
  ON exam_composition_rules FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users 
      WHERE admin_users.user_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can view active composition rules"
  ON exam_composition_rules FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Generated Exams Policies
CREATE POLICY "Users can view their own generated exams"
  ON generated_exams FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "System can create generated exams"
  ON generated_exams FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own exam completion"
  ON generated_exams FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- FUNCTION: Generate Random Exam
-- ============================================================================
CREATE OR REPLACE FUNCTION generate_random_exam(
  p_user_id uuid,
  p_set_id uuid,
  p_subject text,
  p_exam_type text DEFAULT 'Standard'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_composition_rules jsonb;
  v_total_questions integer;
  v_category text;
  v_category_config jsonb;
  v_required_count integer;
  v_difficulty_mix jsonb;
  v_selected_questions uuid[] := '{}';
  v_category_questions uuid[];
  v_easy_count integer;
  v_medium_count integer;
  v_hard_count integer;
  v_exam_id uuid;
BEGIN
  -- Check if exam already exists for this user and set
  SELECT id INTO v_exam_id
  FROM generated_exams
  WHERE user_id = p_user_id AND set_id = p_set_id;
  
  IF v_exam_id IS NOT NULL THEN
    RETURN v_exam_id;
  END IF;

  -- Get composition rules
  SELECT composition_rules, total_questions
  INTO v_composition_rules, v_total_questions
  FROM exam_composition_rules
  WHERE subject = p_subject 
    AND exam_type = p_exam_type 
    AND is_active = true
  LIMIT 1;

  IF v_composition_rules IS NULL THEN
    RAISE EXCEPTION 'No composition rules found for subject: % and exam type: %', p_subject, p_exam_type;
  END IF;

  -- Loop through each category in composition rules
  FOR v_category, v_category_config IN 
    SELECT * FROM jsonb_each(v_composition_rules)
  LOOP
    v_required_count := (v_category_config->>'count')::integer;
    v_difficulty_mix := v_category_config->'difficulty_mix';

    -- Calculate difficulty distribution
    v_easy_count := CEIL(v_required_count * COALESCE((v_difficulty_mix->>'easy')::numeric / 100, 0.3));
    v_medium_count := CEIL(v_required_count * COALESCE((v_difficulty_mix->>'medium')::numeric / 100, 0.5));
    v_hard_count := v_required_count - v_easy_count - v_medium_count;

    -- Select Easy questions
    IF v_easy_count > 0 THEN
      SELECT array_agg(id) INTO v_category_questions
      FROM (
        SELECT id FROM question_bank
        WHERE subject = p_subject 
          AND category = v_category
          AND difficulty = 'Easy'
          AND is_active = true
        ORDER BY random()
        LIMIT v_easy_count
      ) sub;
      
      v_selected_questions := v_selected_questions || COALESCE(v_category_questions, '{}');
    END IF;

    -- Select Medium questions
    IF v_medium_count > 0 THEN
      SELECT array_agg(id) INTO v_category_questions
      FROM (
        SELECT id FROM question_bank
        WHERE subject = p_subject 
          AND category = v_category
          AND difficulty = 'Medium'
          AND is_active = true
        ORDER BY random()
        LIMIT v_medium_count
      ) sub;
      
      v_selected_questions := v_selected_questions || COALESCE(v_category_questions, '{}');
    END IF;

    -- Select Hard questions
    IF v_hard_count > 0 THEN
      SELECT array_agg(id) INTO v_category_questions
      FROM (
        SELECT id FROM question_bank
        WHERE subject = p_subject 
          AND category = v_category
          AND difficulty = 'Hard'
          AND is_active = true
        ORDER BY random()
        LIMIT v_hard_count
      ) sub;
      
      v_selected_questions := v_selected_questions || COALESCE(v_category_questions, '{}');
    END IF;
  END LOOP;

  -- Validate we have enough questions
  IF array_length(v_selected_questions, 1) < v_total_questions THEN
    RAISE EXCEPTION 'Insufficient questions in bank. Required: %, Available: %', 
      v_total_questions, 
      array_length(v_selected_questions, 1);
  END IF;

  -- Create generated exam record
  INSERT INTO generated_exams (
    user_id,
    set_id,
    subject,
    exam_type,
    question_ids,
    composition_snapshot
  ) VALUES (
    p_user_id,
    p_set_id,
    p_subject,
    p_exam_type,
    v_selected_questions,
    v_composition_rules
  )
  RETURNING id INTO v_exam_id;

  -- Update question usage statistics
  UPDATE question_bank
  SET times_used = times_used + 1,
      updated_at = now()
  WHERE id = ANY(v_selected_questions);

  RETURN v_exam_id;
END;
$$;

-- ============================================================================
-- FUNCTION: Get Questions for Generated Exam
-- ============================================================================
CREATE OR REPLACE FUNCTION get_exam_questions(p_exam_id uuid)
RETURNS TABLE (
  question_number integer,
  id uuid,
  chinese_text text,
  pinyin_text text,
  english_text text,
  option_a_chinese text,
  option_b_chinese text,
  option_c_chinese text,
  option_d_chinese text,
  option_a_pinyin text,
  option_b_pinyin text,
  option_c_pinyin text,
  option_d_pinyin text,
  option_a_english text,
  option_b_english text,
  option_c_english text,
  option_d_english text,
  correct_answer text,
  explanation_chinese text,
  explanation_english text,
  category text,
  difficulty text,
  image_url text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ROW_NUMBER() OVER ()::integer AS question_number,
    qb.id,
    qb.chinese_text,
    qb.pinyin_text,
    qb.english_text,
    qb.option_a_chinese,
    qb.option_b_chinese,
    qb.option_c_chinese,
    qb.option_d_chinese,
    qb.option_a_pinyin,
    qb.option_b_pinyin,
    qb.option_c_pinyin,
    qb.option_d_pinyin,
    qb.option_a_english,
    qb.option_b_english,
    qb.option_c_english,
    qb.option_d_english,
    qb.correct_answer,
    qb.explanation_chinese,
    qb.explanation_english,
    qb.category,
    qb.difficulty,
    qb.image_url
  FROM question_bank qb
  WHERE qb.id = ANY(
    SELECT unnest(question_ids) 
    FROM generated_exams 
    WHERE id = p_exam_id
  );
END;
$$;

-- ============================================================================
-- SAMPLE DATA: Mathematics Composition Rules
-- ============================================================================
INSERT INTO exam_composition_rules (
  subject,
  exam_type,
  composition_rules,
  total_questions,
  time_limit_minutes,
  passing_score
) VALUES (
  'Mathematics',
  'Standard',
  '{
    "Algebra dan Fungsi": {
      "count": 17,
      "percentage": 35,
      "difficulty_mix": {"easy": 35, "medium": 45, "hard": 20}
    },
    "Kalkulus": {
      "count": 14,
      "percentage": 30,
      "difficulty_mix": {"easy": 30, "medium": 50, "hard": 20}
    },
    "Geometri dan Vektor": {
      "count": 10,
      "percentage": 20,
      "difficulty_mix": {"easy": 40, "medium": 40, "hard": 20}
    },
    "Probabilitas dan Statistika": {
      "count": 7,
      "percentage": 15,
      "difficulty_mix": {"easy": 45, "medium": 40, "hard": 15}
    }
  }'::jsonb,
  48,
  90,
  70.0
)
ON CONFLICT (subject, exam_type) DO UPDATE
SET 
  composition_rules = EXCLUDED.composition_rules,
  total_questions = EXCLUDED.total_questions,
  updated_at = now();

-- ============================================================================
-- COMMENTS
-- ============================================================================
COMMENT ON TABLE question_bank IS 'Central repository for all questions across subjects';
COMMENT ON TABLE exam_composition_rules IS 'Defines how exams are composed from question bank';
COMMENT ON TABLE generated_exams IS 'Tracks dynamically generated exams for each user';
COMMENT ON FUNCTION generate_random_exam IS 'Generates randomized exam based on composition rules';
COMMENT ON FUNCTION get_exam_questions IS 'Retrieves questions for a generated exam';

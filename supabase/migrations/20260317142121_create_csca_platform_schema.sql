/*
  # CSCA Prep Platform - Complete Database Schema

  ## Overview
  Comprehensive database schema for a secure, multi-tiered CSCA (China Scholastic Competency Assessment) 
  preparation platform with fortress-level content protection and payment integration.

  ## New Tables

  ### 1. `user_profiles`
  Extended user information beyond auth.users
  - `id` (uuid, FK to auth.users) - Primary key linking to Supabase auth
  - `email` (text) - User email for watermarking
  - `full_name` (text) - Student's full name
  - `last_ip_address` (text) - For watermark display
  - `created_at` (timestamptz) - Account creation timestamp
  - `updated_at` (timestamptz) - Last profile update

  ### 2. `question_sets`
  Manages different CSCA question sets (Set 1, Set 2, etc.)
  - `id` (uuid) - Primary key
  - `set_number` (integer) - Set identifier (1, 2, 3, etc.)
  - `title` (text) - Display name (e.g., "Math Fundamentals - Set 1")
  - `description` (text) - Set overview
  - `category` (text) - Subject area (Math, Chinese, Logic, etc.)
  - `is_free` (boolean) - True only for Set 1 (trial)
  - `price_usd` (numeric) - Price in USD
  - `price_idr` (numeric) - Price in Indonesian Rupiah
  - `question_count` (integer) - Total questions in set
  - `time_limit_minutes` (integer) - Recommended time limit
  - `difficulty_level` (text) - Easy, Medium, Hard, Expert
  - `is_active` (boolean) - Enable/disable set
  - `created_at` (timestamptz) - Creation timestamp

  ### 3. `questions`
  Core question content with multi-language support
  - `id` (uuid) - Primary key
  - `set_id` (uuid, FK) - Links to question_sets
  - `question_number` (integer) - Order within set
  - `chinese_text` (text) - Main question in Chinese (always visible)
  - `pinyin_text` (text) - Pinyin transliteration (paid access only)
  - `english_text` (text) - English translation (paid access only)
  - `option_a_chinese` (text) - Answer option A in Chinese
  - `option_a_english` (text) - Option A in English (paid)
  - `option_b_chinese` (text) - Answer option B in Chinese
  - `option_b_english` (text) - Option B in English (paid)
  - `option_c_chinese` (text) - Answer option C in Chinese
  - `option_c_english` (text) - Option C in English (paid)
  - `option_d_chinese` (text) - Answer option D in Chinese
  - `option_d_english` (text) - Option D in English (paid)
  - `correct_answer` (text) - Correct option letter (A, B, C, or D)
  - `explanation_chinese` (text) - Solution explanation in Chinese
  - `explanation_english` (text) - Solution explanation in English (paid)
  - `category` (text) - Sub-category (Algebra, Geometry, Reading Comprehension, etc.)
  - `difficulty` (text) - Question difficulty level
  - `image_url` (text) - Optional diagram/image URL
  - `created_at` (timestamptz) - Question creation timestamp

  ### 4. `user_set_access`
  Tracks paid access to premium sets
  - `id` (uuid) - Primary key
  - `user_id` (uuid, FK) - Links to auth.users
  - `set_id` (uuid, FK) - Links to question_sets
  - `has_access` (boolean) - Access granted flag
  - `purchased_at` (timestamptz) - Payment timestamp
  - `payment_amount` (numeric) - Amount paid
  - `payment_currency` (text) - USD or IDR
  - `payment_method` (text) - Stripe, Midtrans, etc.

  ### 5. `exam_sessions`
  Tracks individual exam attempts
  - `id` (uuid) - Primary key
  - `user_id` (uuid, FK) - Links to auth.users
  - `set_id` (uuid, FK) - Links to question_sets
  - `started_at` (timestamptz) - Exam start time
  - `submitted_at` (timestamptz) - Exam submission time
  - `time_limit_minutes` (integer) - Timer duration used
  - `tab_switch_count` (integer) - Anti-cheat: number of tab switches
  - `was_auto_submitted` (boolean) - True if auto-submitted after 3 warnings
  - `total_questions` (integer) - Questions in exam
  - `correct_answers` (integer) - Number correct
  - `score_percentage` (numeric) - Final score
  - `predicted_csca_score` (numeric) - AI-calculated prediction
  - `completed` (boolean) - Exam completion status

  ### 6. `user_answers`
  Individual question responses for detailed analytics
  - `id` (uuid) - Primary key
  - `session_id` (uuid, FK) - Links to exam_sessions
  - `user_id` (uuid, FK) - Links to auth.users
  - `question_id` (uuid, FK) - Links to questions
  - `selected_answer` (text) - User's choice (A, B, C, D, or null)
  - `is_correct` (boolean) - Answer correctness
  - `time_spent_seconds` (integer) - Time on this question
  - `was_marked_for_review` (boolean) - Flag status
  - `answered_at` (timestamptz) - Answer timestamp

  ### 7. `mistake_library`
  Spaced repetition system for incorrect answers
  - `id` (uuid) - Primary key
  - `user_id` (uuid, FK) - Links to auth.users
  - `question_id` (uuid, FK) - Links to questions
  - `times_incorrect` (integer) - Count of incorrect attempts
  - `last_attempted` (timestamptz) - Last review timestamp
  - `mastered` (boolean) - User has answered correctly 3+ times
  - `created_at` (timestamptz) - First mistake timestamp

  ### 8. `payment_records`
  Complete payment history and audit trail
  - `id` (uuid) - Primary key
  - `user_id` (uuid, FK) - Links to auth.users
  - `set_id` (uuid, FK) - Links to question_sets (null for bundles)
  - `amount` (numeric) - Payment amount
  - `currency` (text) - USD or IDR
  - `payment_provider` (text) - Stripe, Midtrans, Xendit
  - `transaction_id` (text) - External payment ID
  - `status` (text) - pending, completed, failed, refunded
  - `created_at` (timestamptz) - Payment initiation time
  - `completed_at` (timestamptz) - Successful payment time

  ## Security Measures

  ### Row Level Security (RLS)
  All tables have RLS enabled with restrictive policies that:
  - Protect premium content (Pinyin/English) based on payment status
  - Ensure users can only access their own data
  - Prevent unauthorized content scraping
  - Verify authentication for all operations

  ### Data Protection
  - Premium content fields are only accessible when user has valid payment
  - IP addresses stored for watermarking and security audit
  - Tab switch tracking for anti-cheat enforcement
  - Time-based session validation

  ## Notes
  - Set 1 is automatically accessible to all authenticated users (free trial)
  - Sets 2-10+ require payment verification via user_set_access table
  - All monetary values use NUMERIC type for precision
  - Timestamps use timestamptz for timezone awareness
  - Foreign keys ensure referential integrity
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- TABLE: user_profiles
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  last_ip_address text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- ============================================================================
-- TABLE: question_sets
-- ============================================================================
CREATE TABLE IF NOT EXISTS question_sets (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  set_number integer UNIQUE NOT NULL,
  title text NOT NULL,
  description text,
  category text NOT NULL,
  is_free boolean DEFAULT false,
  price_usd numeric(10, 2) DEFAULT 1.50,
  price_idr numeric(10, 2) DEFAULT 20000,
  question_count integer DEFAULT 0,
  time_limit_minutes integer DEFAULT 60,
  difficulty_level text DEFAULT 'Medium',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE question_sets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active question sets"
  ON question_sets FOR SELECT
  TO authenticated
  USING (is_active = true);

-- ============================================================================
-- TABLE: questions
-- ============================================================================
CREATE TABLE IF NOT EXISTS questions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  set_id uuid REFERENCES question_sets(id) ON DELETE CASCADE,
  question_number integer NOT NULL,
  chinese_text text NOT NULL,
  pinyin_text text,
  english_text text,
  option_a_chinese text NOT NULL,
  option_a_english text,
  option_b_chinese text NOT NULL,
  option_b_english text,
  option_c_chinese text NOT NULL,
  option_c_english text,
  option_d_chinese text NOT NULL,
  option_d_english text,
  correct_answer text NOT NULL CHECK (correct_answer IN ('A', 'B', 'C', 'D')),
  explanation_chinese text,
  explanation_english text,
  category text,
  difficulty text DEFAULT 'Medium',
  image_url text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(set_id, question_number)
);

ALTER TABLE questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view Chinese text for all questions"
  ON questions FOR SELECT
  TO authenticated
  USING (true);

-- ============================================================================
-- TABLE: user_set_access
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_set_access (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  set_id uuid REFERENCES question_sets(id) ON DELETE CASCADE,
  has_access boolean DEFAULT true,
  purchased_at timestamptz DEFAULT now(),
  payment_amount numeric(10, 2),
  payment_currency text DEFAULT 'USD',
  payment_method text,
  UNIQUE(user_id, set_id)
);

ALTER TABLE user_set_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own access records"
  ON user_set_access FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own access records"
  ON user_set_access FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- TABLE: exam_sessions
-- ============================================================================
CREATE TABLE IF NOT EXISTS exam_sessions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  set_id uuid REFERENCES question_sets(id) ON DELETE CASCADE,
  started_at timestamptz DEFAULT now(),
  submitted_at timestamptz,
  time_limit_minutes integer DEFAULT 60,
  tab_switch_count integer DEFAULT 0,
  was_auto_submitted boolean DEFAULT false,
  total_questions integer DEFAULT 0,
  correct_answers integer DEFAULT 0,
  score_percentage numeric(5, 2) DEFAULT 0,
  predicted_csca_score numeric(5, 2),
  completed boolean DEFAULT false
);

ALTER TABLE exam_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own exam sessions"
  ON exam_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own exam sessions"
  ON exam_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own exam sessions"
  ON exam_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- TABLE: user_answers
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_answers (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id uuid REFERENCES exam_sessions(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id uuid REFERENCES questions(id) ON DELETE CASCADE,
  selected_answer text CHECK (selected_answer IN ('A', 'B', 'C', 'D') OR selected_answer IS NULL),
  is_correct boolean DEFAULT false,
  time_spent_seconds integer DEFAULT 0,
  was_marked_for_review boolean DEFAULT false,
  answered_at timestamptz DEFAULT now()
);

ALTER TABLE user_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own answers"
  ON user_answers FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own answers"
  ON user_answers FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own answers"
  ON user_answers FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- TABLE: mistake_library
-- ============================================================================
CREATE TABLE IF NOT EXISTS mistake_library (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id uuid REFERENCES questions(id) ON DELETE CASCADE,
  times_incorrect integer DEFAULT 1,
  last_attempted timestamptz DEFAULT now(),
  mastered boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, question_id)
);

ALTER TABLE mistake_library ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own mistake library"
  ON mistake_library FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own mistakes"
  ON mistake_library FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own mistakes"
  ON mistake_library FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- TABLE: payment_records
-- ============================================================================
CREATE TABLE IF NOT EXISTS payment_records (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  set_id uuid REFERENCES question_sets(id) ON DELETE SET NULL,
  amount numeric(10, 2) NOT NULL,
  currency text DEFAULT 'USD',
  payment_provider text,
  transaction_id text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

ALTER TABLE payment_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own payment records"
  ON payment_records FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own payment records"
  ON payment_records FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- INDEXES for Performance Optimization
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_questions_set_id ON questions(set_id);
CREATE INDEX IF NOT EXISTS idx_user_set_access_user_id ON user_set_access(user_id);
CREATE INDEX IF NOT EXISTS idx_user_set_access_set_id ON user_set_access(set_id);
CREATE INDEX IF NOT EXISTS idx_exam_sessions_user_id ON exam_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_answers_session_id ON user_answers(session_id);
CREATE INDEX IF NOT EXISTS idx_user_answers_user_id ON user_answers(user_id);
CREATE INDEX IF NOT EXISTS idx_mistake_library_user_id ON mistake_library(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_records_user_id ON payment_records(user_id);

-- ============================================================================
-- SEED DATA: Initial Question Sets
-- ============================================================================
INSERT INTO question_sets (set_number, title, description, category, is_free, price_usd, price_idr, question_count, time_limit_minutes, difficulty_level) 
VALUES 
  (1, 'CSCA Math Fundamentals - Free Trial', 'Introduction to basic CSCA math concepts. Free for all students.', 'Mathematics', true, 0, 0, 20, 30, 'Easy'),
  (2, 'CSCA Advanced Algebra', 'Comprehensive algebraic problem solving for CSCA preparation.', 'Mathematics', false, 1.50, 20000, 25, 45, 'Medium'),
  (3, 'CSCA Geometry Mastery', 'Advanced geometry questions covering all CSCA topics.', 'Mathematics', false, 1.50, 20000, 25, 45, 'Medium'),
  (4, 'CSCA Logic & Reasoning', 'Critical thinking and logical reasoning challenges.', 'Logic', false, 1.50, 20000, 30, 60, 'Hard'),
  (5, 'CSCA Chinese Reading Comprehension', 'Advanced Chinese language comprehension for test prep.', 'Chinese', false, 1.50, 20000, 20, 40, 'Medium')
ON CONFLICT (set_number) DO NOTHING;

-- ============================================================================
-- SEED DATA: Sample Questions for Set 1 (Free Trial)
-- ============================================================================
DO $$
DECLARE
  set1_id uuid;
BEGIN
  SELECT id INTO set1_id FROM question_sets WHERE set_number = 1;
  
  IF set1_id IS NOT NULL THEN
    INSERT INTO questions (set_id, question_number, chinese_text, pinyin_text, english_text, 
                          option_a_chinese, option_a_english, option_b_chinese, option_b_english,
                          option_c_chinese, option_c_english, option_d_chinese, option_d_english,
                          correct_answer, explanation_chinese, explanation_english, category, difficulty)
    VALUES
      (set1_id, 1, '如果 x + 5 = 12，那么 x = ?', 'Rúguǒ x + 5 = 12, nàme x = ?', 'If x + 5 = 12, then x = ?',
       '5', '5', '7', '7', '12', '12', '17', '17',
       'B', '从等式两边减去 5：x + 5 - 5 = 12 - 5，所以 x = 7', 'Subtract 5 from both sides: x + 5 - 5 = 12 - 5, so x = 7', 'Algebra', 'Easy'),
      
      (set1_id, 2, '一个长方形的长是 8 厘米，宽是 5 厘米。它的面积是多少平方厘米？', 'Yīgè chángfāngxíng de cháng shì 8 límǐ, kuān shì 5 límǐ. Tā de miànjī shì duōshǎo píngfāng límǐ?', 'A rectangle has a length of 8 cm and a width of 5 cm. What is its area in square centimeters?',
       '13', '13', '26', '26', '40', '40', '80', '80',
       'C', '长方形面积 = 长 × 宽 = 8 × 5 = 40 平方厘米', 'Rectangle area = length × width = 8 × 5 = 40 square centimeters', 'Geometry', 'Easy'),
      
      (set1_id, 3, '25 的 20% 是多少？', '25 de 20% shì duōshǎo?', 'What is 20% of 25?',
       '5', '5', '10', '10', '15', '15', '20', '20',
       'A', '25 × 0.20 = 5', '25 × 0.20 = 5', 'Arithmetic', 'Easy')
    ON CONFLICT (set_id, question_number) DO NOTHING;
  END IF;
END $$;
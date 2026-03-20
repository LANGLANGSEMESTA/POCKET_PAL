/*
  # Comprehensive Security and Performance Fixes

  ## 1. Missing Foreign Key Indexes
  Adds indexes to foreign keys for optimal query performance:
    - question_bank.created_by
    - site_settings.updated_by
    - subscription_renewals.payment_record_id
    - subscription_renewals.user_subscription_id
    - user_subscriptions.package_id

  ## 2. RLS Policy Optimization
  Optimizes all RLS policies by wrapping auth functions in SELECT statements to prevent re-evaluation per row:
    - subject_glossary (3 policies)
    - user_glossary_bookmarks (3 policies)
    - glossary_terms (3 policies)
    - user_glossary_favorites (3 policies)
    - glossary_search_history (2 policies)
    - question_bank (2 policies)
    - exam_composition_rules (1 policy)
    - generated_exams (3 policies)
    - site_settings (2 policies)
    - subscription_packages (1 policy)
    - user_subscriptions (3 policies)
    - subscription_renewals (2 policies)

  ## 3. Remove Unused Indexes
  Drops indexes that are not being used to reduce storage and improve write performance

  ## 4. Function Security
  Sets secure search_path for all functions to prevent SQL injection

  ## Important Notes
  - All changes are idempotent and safe to run multiple times
  - RLS policies are recreated with optimized versions
  - Unused indexes are only dropped if they exist
  - Function security is hardened against search_path attacks
*/

-- =====================================================
-- PART 1: ADD MISSING FOREIGN KEY INDEXES
-- =====================================================

-- Index for question_bank.created_by
CREATE INDEX IF NOT EXISTS idx_question_bank_created_by 
ON question_bank(created_by);

-- Index for site_settings.updated_by
CREATE INDEX IF NOT EXISTS idx_site_settings_updated_by 
ON site_settings(updated_by);

-- Index for subscription_renewals foreign keys
CREATE INDEX IF NOT EXISTS idx_subscription_renewals_payment_record 
ON subscription_renewals(payment_record_id);

CREATE INDEX IF NOT EXISTS idx_subscription_renewals_user_subscription 
ON subscription_renewals(user_subscription_id);

-- Index for user_subscriptions.package_id
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_package 
ON user_subscriptions(package_id);

-- =====================================================
-- PART 2: OPTIMIZE RLS POLICIES
-- =====================================================

-- subject_glossary policies
DROP POLICY IF EXISTS "Admins can create glossary entries" ON subject_glossary;
CREATE POLICY "Admins can create glossary entries"
  ON subject_glossary FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT is_admin(auth.uid())));

DROP POLICY IF EXISTS "Admins can update glossary entries" ON subject_glossary;
CREATE POLICY "Admins can update glossary entries"
  ON subject_glossary FOR UPDATE
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

DROP POLICY IF EXISTS "Admins can delete glossary entries" ON subject_glossary;
CREATE POLICY "Admins can delete glossary entries"
  ON subject_glossary FOR DELETE
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

-- user_glossary_bookmarks policies
DROP POLICY IF EXISTS "Users can view own bookmarks" ON user_glossary_bookmarks;
CREATE POLICY "Users can view own bookmarks"
  ON user_glossary_bookmarks FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can create own bookmarks" ON user_glossary_bookmarks;
CREATE POLICY "Users can create own bookmarks"
  ON user_glossary_bookmarks FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can delete own bookmarks" ON user_glossary_bookmarks;
CREATE POLICY "Users can delete own bookmarks"
  ON user_glossary_bookmarks FOR DELETE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- glossary_terms policies
DROP POLICY IF EXISTS "Admins can insert glossary terms" ON glossary_terms;
CREATE POLICY "Admins can insert glossary terms"
  ON glossary_terms FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT is_admin(auth.uid())));

DROP POLICY IF EXISTS "Admins can update glossary terms" ON glossary_terms;
CREATE POLICY "Admins can update glossary terms"
  ON glossary_terms FOR UPDATE
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

DROP POLICY IF EXISTS "Admins can delete glossary terms" ON glossary_terms;
CREATE POLICY "Admins can delete glossary terms"
  ON glossary_terms FOR DELETE
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

-- user_glossary_favorites policies
DROP POLICY IF EXISTS "Users can view own favorites" ON user_glossary_favorites;
CREATE POLICY "Users can view own favorites"
  ON user_glossary_favorites FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can add own favorites" ON user_glossary_favorites;
CREATE POLICY "Users can add own favorites"
  ON user_glossary_favorites FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can delete own favorites" ON user_glossary_favorites;
CREATE POLICY "Users can delete own favorites"
  ON user_glossary_favorites FOR DELETE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- glossary_search_history policies
DROP POLICY IF EXISTS "Users can view own search history" ON glossary_search_history;
CREATE POLICY "Users can view own search history"
  ON glossary_search_history FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can insert own search history" ON glossary_search_history;
CREATE POLICY "Users can insert own search history"
  ON glossary_search_history FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- question_bank policies
DROP POLICY IF EXISTS "Admins can manage question bank" ON question_bank;
CREATE POLICY "Admins can manage question bank"
  ON question_bank FOR ALL
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

DROP POLICY IF EXISTS "Users can view active questions in their exams" ON question_bank;
CREATE POLICY "Users can view active questions in their exams"
  ON question_bank FOR SELECT
  TO authenticated
  USING (
    is_active = true AND
    EXISTS (
      SELECT 1 FROM generated_exams ge
      WHERE ge.user_id = (SELECT auth.uid())
      AND ge.question_ids::text LIKE '%' || question_bank.id::text || '%'
    )
  );

-- exam_composition_rules policies
DROP POLICY IF EXISTS "Admins can manage composition rules" ON exam_composition_rules;
CREATE POLICY "Admins can manage composition rules"
  ON exam_composition_rules FOR ALL
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

-- generated_exams policies
DROP POLICY IF EXISTS "Users can view their own generated exams" ON generated_exams;
CREATE POLICY "Users can view their own generated exams"
  ON generated_exams FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "System can create generated exams" ON generated_exams;
CREATE POLICY "System can create generated exams"
  ON generated_exams FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can update their own exam completion" ON generated_exams;
CREATE POLICY "Users can update their own exam completion"
  ON generated_exams FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- site_settings policies
DROP POLICY IF EXISTS "Admins can update site settings" ON site_settings;
CREATE POLICY "Admins can update site settings"
  ON site_settings FOR UPDATE
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

DROP POLICY IF EXISTS "Admins can insert site settings" ON site_settings;
CREATE POLICY "Admins can insert site settings"
  ON site_settings FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT is_admin(auth.uid())));

-- subscription_packages policies
DROP POLICY IF EXISTS "Admins can manage packages" ON subscription_packages;
CREATE POLICY "Admins can manage packages"
  ON subscription_packages FOR ALL
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

-- user_subscriptions policies
DROP POLICY IF EXISTS "Users can view own subscriptions" ON user_subscriptions;
CREATE POLICY "Users can view own subscriptions"
  ON user_subscriptions FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Admins can view all subscriptions" ON user_subscriptions;
CREATE POLICY "Admins can view all subscriptions"
  ON user_subscriptions FOR SELECT
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

DROP POLICY IF EXISTS "Admins can manage subscriptions" ON user_subscriptions;
CREATE POLICY "Admins can manage subscriptions"
  ON user_subscriptions FOR ALL
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

-- subscription_renewals policies
DROP POLICY IF EXISTS "Users can view own renewal history" ON subscription_renewals;
CREATE POLICY "Users can view own renewal history"
  ON subscription_renewals FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_subscriptions 
      WHERE id = subscription_renewals.user_subscription_id 
      AND user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "Admins can view all renewals" ON subscription_renewals;
CREATE POLICY "Admins can view all renewals"
  ON subscription_renewals FOR SELECT
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

-- =====================================================
-- PART 3: DROP UNUSED INDEXES
-- =====================================================

-- Drop unused indexes identified by Supabase
DROP INDEX IF EXISTS idx_user_badges_badge_id;
DROP INDEX IF EXISTS idx_notifications_user_id;
DROP INDEX IF EXISTS idx_notifications_is_read;
DROP INDEX IF EXISTS idx_activity_logs_user_id;
DROP INDEX IF EXISTS idx_activity_logs_activity_type;
DROP INDEX IF EXISTS idx_topic_mastery_user_id;
DROP INDEX IF EXISTS idx_topic_mastery_subject;
DROP INDEX IF EXISTS idx_qbank_subject_category;
DROP INDEX IF EXISTS idx_qbank_difficulty;
DROP INDEX IF EXISTS idx_qbank_subject_difficulty;
DROP INDEX IF EXISTS idx_qbank_tags;
DROP INDEX IF EXISTS idx_qbank_analytics;
DROP INDEX IF EXISTS idx_referral_signups_referrer;
DROP INDEX IF EXISTS idx_referral_signups_referee;
DROP INDEX IF EXISTS idx_referral_rewards_user_id;
DROP INDEX IF EXISTS idx_purchase_history_user_id;
DROP INDEX IF EXISTS idx_purchase_history_set_number;
DROP INDEX IF EXISTS idx_composition_subject;
DROP INDEX IF EXISTS idx_admin_users_created_by;
DROP INDEX IF EXISTS idx_announcements_created_by;
DROP INDEX IF EXISTS idx_exam_sessions_set_id;
DROP INDEX IF EXISTS idx_manual_payment_verified_by;
DROP INDEX IF EXISTS idx_mistake_library_question_id;
DROP INDEX IF EXISTS idx_payment_records_set_id;
DROP INDEX IF EXISTS idx_referral_rewards_set_id;
DROP INDEX IF EXISTS idx_referral_rewards_triggered_by;
DROP INDEX IF EXISTS idx_report_exports_generated_by;
DROP INDEX IF EXISTS idx_user_answers_question_id;
DROP INDEX IF EXISTS idx_user_purchase_history_payment_id;
DROP INDEX IF EXISTS idx_user_purchase_history_set_id;
DROP INDEX IF EXISTS idx_generated_exams_user;
DROP INDEX IF EXISTS idx_generated_exams_set;
DROP INDEX IF EXISTS idx_questions_set_id;
DROP INDEX IF EXISTS idx_user_set_access_set_id;
DROP INDEX IF EXISTS idx_user_answers_session_id;
DROP INDEX IF EXISTS idx_mistake_library_user_id;
DROP INDEX IF EXISTS idx_payment_records_user_id;
DROP INDEX IF EXISTS idx_exam_sessions_user_id;
DROP INDEX IF EXISTS idx_exam_sessions_score;
DROP INDEX IF EXISTS idx_exam_sessions_share_token;
DROP INDEX IF EXISTS idx_question_sets_subject;
DROP INDEX IF EXISTS idx_user_gamification_total_xp;
DROP INDEX IF EXISTS idx_user_gamification_level;
DROP INDEX IF EXISTS idx_xp_activities_user_id;
DROP INDEX IF EXISTS idx_xp_activities_created_at;
DROP INDEX IF EXISTS idx_xp_activities_activity_type;
DROP INDEX IF EXISTS idx_manual_payments_user_id;
DROP INDEX IF EXISTS idx_manual_payments_set_id;
DROP INDEX IF EXISTS idx_manual_payments_status;
DROP INDEX IF EXISTS idx_manual_payments_submitted_at;
DROP INDEX IF EXISTS idx_promo_coupons_active;
DROP INDEX IF EXISTS idx_promo_coupons_code;
DROP INDEX IF EXISTS idx_coupon_claims_user;
DROP INDEX IF EXISTS idx_coupon_claims_coupon;
DROP INDEX IF EXISTS idx_site_settings_key;
DROP INDEX IF EXISTS idx_site_settings_category;
DROP INDEX IF EXISTS idx_subscription_packages_active;
DROP INDEX IF EXISTS idx_user_subscriptions_user;
DROP INDEX IF EXISTS idx_user_subscriptions_status;
DROP INDEX IF EXISTS idx_subscription_renewals_user;
DROP INDEX IF EXISTS idx_user_set_access_subscription;
DROP INDEX IF EXISTS idx_user_set_access_expiry;
DROP INDEX IF EXISTS idx_coupon_claims_used_for_set_id;
DROP INDEX IF EXISTS idx_promo_coupons_created_by;
DROP INDEX IF EXISTS idx_glossary_subject;
DROP INDEX IF EXISTS idx_glossary_category;
DROP INDEX IF EXISTS idx_glossary_difficulty;
DROP INDEX IF EXISTS idx_glossary_created_by;
DROP INDEX IF EXISTS idx_user_bookmarks_user_id;
DROP INDEX IF EXISTS idx_user_bookmarks_glossary_id;
DROP INDEX IF EXISTS idx_glossary_search;
DROP INDEX IF EXISTS idx_user_profiles_language;
DROP INDEX IF EXISTS idx_user_favorites_user_id;
DROP INDEX IF EXISTS idx_user_favorites_term_id;
DROP INDEX IF EXISTS idx_glossary_terms_category;
DROP INDEX IF EXISTS idx_glossary_terms_difficulty;
DROP INDEX IF EXISTS idx_glossary_terms_active;
DROP INDEX IF EXISTS idx_glossary_terms_chinese;
DROP INDEX IF EXISTS idx_glossary_terms_pinyin;
DROP INDEX IF EXISTS idx_glossary_terms_english;
DROP INDEX IF EXISTS idx_search_history_user_id;

-- =====================================================
-- PART 4: SECURE FUNCTION SEARCH PATHS
-- =====================================================

-- Secure search_path for all functions
ALTER FUNCTION generate_random_exam SET search_path = public, pg_temp;
ALTER FUNCTION get_exam_questions SET search_path = public, pg_temp;
ALTER FUNCTION update_site_settings_timestamp SET search_path = public, pg_temp;
ALTER FUNCTION check_subscription_expiry SET search_path = public, pg_temp;
ALTER FUNCTION handle_subscription_purchase SET search_path = public, pg_temp;
ALTER FUNCTION update_updated_at_column SET search_path = public, pg_temp;
ALTER FUNCTION update_glossary_updated_at SET search_path = public, pg_temp;
ALTER FUNCTION increment_term_usage SET search_path = public, pg_temp;

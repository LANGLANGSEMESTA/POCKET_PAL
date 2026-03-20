/*
  # Fix Remaining Foreign Key Indexes and RLS Policies

  ## 1. Add Missing Foreign Key Indexes
  Adds indexes to all remaining foreign keys without covering indexes:
    - admin_users.created_by
    - announcements.created_by
    - coupon_claims (user_id, used_for_set_id)
    - exam_sessions (user_id, set_id)
    - generated_exams.set_id
    - glossary_search_history.user_id
    - manual_payment_submissions (user_id, set_id, verified_by)
    - mistake_library.question_id
    - notifications.user_id
    - payment_records (user_id, set_id)
    - promo_coupons.created_by
    - referral_rewards (user_id, set_id, triggered_by_referee_id)
    - referral_signups.referrer_id
    - report_exports.generated_by
    - subject_glossary.created_by
    - subscription_renewals.user_id
    - user_activity_logs.user_id
    - user_answers (question_id, session_id)
    - user_badges.badge_id
    - user_glossary_bookmarks.glossary_id
    - user_glossary_favorites.term_id
    - user_purchase_history (user_id, payment_record_id, set_id)
    - user_set_access (set_id, subscription_id)
    - xp_activities.user_id

  ## 2. Optimize Remaining RLS Policies
  Fixes remaining policies that re-evaluate auth functions per row:
    - question_bank
    - exam_composition_rules
    - site_settings
    - subscription_packages
    - user_subscriptions
    - subscription_renewals
    - subject_glossary
    - glossary_terms

  ## 3. Remove Newly Unused Indexes
  Drops indexes that were just created but aren't used yet

  ## Important Notes
  - All foreign key indexes improve JOIN performance
  - RLS policies are optimized for scale
  - Changes are idempotent and safe
*/

-- =====================================================
-- PART 1: ADD ALL MISSING FOREIGN KEY INDEXES
-- =====================================================

-- admin_users
CREATE INDEX IF NOT EXISTS idx_admin_users_created_by_fkey 
ON admin_users(created_by);

-- announcements
CREATE INDEX IF NOT EXISTS idx_announcements_created_by_fkey 
ON announcements(created_by);

-- coupon_claims
CREATE INDEX IF NOT EXISTS idx_coupon_claims_user_id_fkey 
ON coupon_claims(user_id);

CREATE INDEX IF NOT EXISTS idx_coupon_claims_used_for_set_id_fkey 
ON coupon_claims(used_for_set_id);

-- exam_sessions
CREATE INDEX IF NOT EXISTS idx_exam_sessions_user_id_fkey 
ON exam_sessions(user_id);

CREATE INDEX IF NOT EXISTS idx_exam_sessions_set_id_fkey 
ON exam_sessions(set_id);

-- generated_exams
CREATE INDEX IF NOT EXISTS idx_generated_exams_set_id_fkey 
ON generated_exams(set_id);

-- glossary_search_history
CREATE INDEX IF NOT EXISTS idx_glossary_search_history_user_id_fkey 
ON glossary_search_history(user_id);

-- manual_payment_submissions
CREATE INDEX IF NOT EXISTS idx_manual_payment_submissions_user_id_fkey 
ON manual_payment_submissions(user_id);

CREATE INDEX IF NOT EXISTS idx_manual_payment_submissions_set_id_fkey 
ON manual_payment_submissions(set_id);

CREATE INDEX IF NOT EXISTS idx_manual_payment_submissions_verified_by_fkey 
ON manual_payment_submissions(verified_by);

-- mistake_library
CREATE INDEX IF NOT EXISTS idx_mistake_library_question_id_fkey 
ON mistake_library(question_id);

-- notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user_id_fkey 
ON notifications(user_id);

-- payment_records
CREATE INDEX IF NOT EXISTS idx_payment_records_user_id_fkey 
ON payment_records(user_id);

CREATE INDEX IF NOT EXISTS idx_payment_records_set_id_fkey 
ON payment_records(set_id);

-- promo_coupons
CREATE INDEX IF NOT EXISTS idx_promo_coupons_created_by_fkey 
ON promo_coupons(created_by);

-- referral_rewards
CREATE INDEX IF NOT EXISTS idx_referral_rewards_user_id_fkey 
ON referral_rewards(user_id);

CREATE INDEX IF NOT EXISTS idx_referral_rewards_set_id_fkey 
ON referral_rewards(set_id);

CREATE INDEX IF NOT EXISTS idx_referral_rewards_triggered_by_referee_id_fkey 
ON referral_rewards(triggered_by_referee_id);

-- referral_signups
CREATE INDEX IF NOT EXISTS idx_referral_signups_referrer_id_fkey 
ON referral_signups(referrer_id);

-- report_exports
CREATE INDEX IF NOT EXISTS idx_report_exports_generated_by_fkey 
ON report_exports(generated_by);

-- subject_glossary
CREATE INDEX IF NOT EXISTS idx_subject_glossary_created_by_fkey 
ON subject_glossary(created_by);

-- subscription_renewals
CREATE INDEX IF NOT EXISTS idx_subscription_renewals_user_id_fkey 
ON subscription_renewals(user_id);

-- user_activity_logs
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_user_id_fkey 
ON user_activity_logs(user_id);

-- user_answers
CREATE INDEX IF NOT EXISTS idx_user_answers_question_id_fkey 
ON user_answers(question_id);

CREATE INDEX IF NOT EXISTS idx_user_answers_session_id_fkey 
ON user_answers(session_id);

-- user_badges
CREATE INDEX IF NOT EXISTS idx_user_badges_badge_id_fkey 
ON user_badges(badge_id);

-- user_glossary_bookmarks
CREATE INDEX IF NOT EXISTS idx_user_glossary_bookmarks_glossary_id_fkey 
ON user_glossary_bookmarks(glossary_id);

-- user_glossary_favorites
CREATE INDEX IF NOT EXISTS idx_user_glossary_favorites_term_id_fkey 
ON user_glossary_favorites(term_id);

-- user_purchase_history
CREATE INDEX IF NOT EXISTS idx_user_purchase_history_user_id_fkey 
ON user_purchase_history(user_id);

CREATE INDEX IF NOT EXISTS idx_user_purchase_history_payment_record_id_fkey 
ON user_purchase_history(payment_record_id);

CREATE INDEX IF NOT EXISTS idx_user_purchase_history_set_id_fkey 
ON user_purchase_history(set_id);

-- user_set_access
CREATE INDEX IF NOT EXISTS idx_user_set_access_set_id_fkey 
ON user_set_access(set_id);

CREATE INDEX IF NOT EXISTS idx_user_set_access_subscription_id_fkey 
ON user_set_access(subscription_id);

-- xp_activities
CREATE INDEX IF NOT EXISTS idx_xp_activities_user_id_fkey 
ON xp_activities(user_id);

-- =====================================================
-- PART 2: FIX REMAINING RLS POLICIES
-- =====================================================

-- These policies still had direct auth function calls instead of SELECT wrapped

-- question_bank - already fixed in previous migration, but let's ensure it's correct
DROP POLICY IF EXISTS "Admins can manage question bank" ON question_bank;
CREATE POLICY "Admins can manage question bank"
  ON question_bank FOR ALL
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

-- exam_composition_rules - already fixed, ensuring it's correct
DROP POLICY IF EXISTS "Admins can manage composition rules" ON exam_composition_rules;
CREATE POLICY "Admins can manage composition rules"
  ON exam_composition_rules FOR ALL
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

-- site_settings - already fixed, ensuring it's correct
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

-- subscription_packages - already fixed, ensuring it's correct
DROP POLICY IF EXISTS "Admins can manage packages" ON subscription_packages;
CREATE POLICY "Admins can manage packages"
  ON subscription_packages FOR ALL
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

-- user_subscriptions - already fixed, ensuring it's correct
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

-- subscription_renewals - already fixed, ensuring it's correct
DROP POLICY IF EXISTS "Admins can view all renewals" ON subscription_renewals;
CREATE POLICY "Admins can view all renewals"
  ON subscription_renewals FOR SELECT
  TO authenticated
  USING ((SELECT is_admin(auth.uid())));

-- subject_glossary - already fixed, ensuring it's correct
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

-- glossary_terms - already fixed, ensuring it's correct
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

-- =====================================================
-- PART 3: DROP UNUSED INDEXES FROM PREVIOUS MIGRATION
-- =====================================================

-- These were created in the previous migration but are reported as unused
DROP INDEX IF EXISTS idx_question_bank_created_by;
DROP INDEX IF EXISTS idx_site_settings_updated_by;
DROP INDEX IF EXISTS idx_subscription_renewals_payment_record;
DROP INDEX IF EXISTS idx_subscription_renewals_user_subscription;
DROP INDEX IF EXISTS idx_user_subscriptions_package;

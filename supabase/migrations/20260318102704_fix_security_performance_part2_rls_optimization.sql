/*
  # Fix Security and Performance - Part 2: RLS Optimization

  1. Optimize RLS Policies
    - Wrap auth.uid() in SELECT to prevent re-evaluation per row
    - Significantly improves query performance at scale
*/

-- user_profiles
DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;

CREATE POLICY "Users can view own profile" ON public.user_profiles FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));
CREATE POLICY "Users can update own profile" ON public.user_profiles FOR UPDATE TO authenticated USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY "Users can insert own profile" ON public.user_profiles FOR INSERT TO authenticated WITH CHECK (id = (SELECT auth.uid()));

-- user_set_access
DROP POLICY IF EXISTS "Users can view own access records" ON public.user_set_access;
DROP POLICY IF EXISTS "Users can insert own access records" ON public.user_set_access;

CREATE POLICY "Users can view own access records" ON public.user_set_access FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users can insert own access records" ON public.user_set_access FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));

-- exam_sessions
DROP POLICY IF EXISTS "Users can view own exam sessions" ON public.exam_sessions;
DROP POLICY IF EXISTS "Users can insert own exam sessions" ON public.exam_sessions;
DROP POLICY IF EXISTS "Users can update own exam sessions" ON public.exam_sessions;

CREATE POLICY "Users can view own exam sessions" ON public.exam_sessions FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users can insert own exam sessions" ON public.exam_sessions FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Users can update own exam sessions" ON public.exam_sessions FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- user_answers
DROP POLICY IF EXISTS "Users can view own answers" ON public.user_answers;
DROP POLICY IF EXISTS "Users can insert own answers" ON public.user_answers;
DROP POLICY IF EXISTS "Users can update own answers" ON public.user_answers;

CREATE POLICY "Users can view own answers" ON public.user_answers FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users can insert own answers" ON public.user_answers FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Users can update own answers" ON public.user_answers FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- mistake_library
DROP POLICY IF EXISTS "Users can view own mistake library" ON public.mistake_library;
DROP POLICY IF EXISTS "Users can insert own mistakes" ON public.mistake_library;
DROP POLICY IF EXISTS "Users can update own mistakes" ON public.mistake_library;

CREATE POLICY "Users can view own mistake library" ON public.mistake_library FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users can insert own mistakes" ON public.mistake_library FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Users can update own mistakes" ON public.mistake_library FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- payment_records
DROP POLICY IF EXISTS "Users can view own payment records" ON public.payment_records;
DROP POLICY IF EXISTS "Users can insert own payment records" ON public.payment_records;

CREATE POLICY "Users can view own payment records" ON public.payment_records FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users can insert own payment records" ON public.payment_records FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));

-- user_badges
DROP POLICY IF EXISTS "Users can view own badges" ON public.user_badges;
CREATE POLICY "Users can view own badges" ON public.user_badges FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- notifications
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;

CREATE POLICY "Users can view own notifications" ON public.notifications FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users can update own notifications" ON public.notifications FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- user_activity_logs
DROP POLICY IF EXISTS "Users can view own activity logs" ON public.user_activity_logs;
CREATE POLICY "Users can view own activity logs" ON public.user_activity_logs FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- learning_streaks
DROP POLICY IF EXISTS "Users can view own streaks" ON public.learning_streaks;
DROP POLICY IF EXISTS "System can manage streaks" ON public.learning_streaks;

CREATE POLICY "Users can view own streaks" ON public.learning_streaks FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "System can manage streaks" ON public.learning_streaks FOR ALL TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- topic_mastery
DROP POLICY IF EXISTS "Users can view own mastery" ON public.topic_mastery;
DROP POLICY IF EXISTS "System can manage topic mastery" ON public.topic_mastery;

CREATE POLICY "Users can view own mastery" ON public.topic_mastery FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "System can manage topic mastery" ON public.topic_mastery FOR ALL TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- user_gamification
DROP POLICY IF EXISTS "Users can view own gamification stats" ON public.user_gamification;
DROP POLICY IF EXISTS "Users can insert own gamification stats" ON public.user_gamification;
DROP POLICY IF EXISTS "Users can update own gamification stats" ON public.user_gamification;

CREATE POLICY "Users can view own gamification stats" ON public.user_gamification FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users can insert own gamification stats" ON public.user_gamification FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Users can update own gamification stats" ON public.user_gamification FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- xp_activities
DROP POLICY IF EXISTS "Users can view own xp activities" ON public.xp_activities;
CREATE POLICY "Users can view own xp activities" ON public.xp_activities FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- user_referrals
DROP POLICY IF EXISTS "Users can view own referral data" ON public.user_referrals;
DROP POLICY IF EXISTS "Users can insert own referral data" ON public.user_referrals;
DROP POLICY IF EXISTS "Users can update own referral data" ON public.user_referrals;

CREATE POLICY "Users can view own referral data" ON public.user_referrals FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users can insert own referral data" ON public.user_referrals FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Users can update own referral data" ON public.user_referrals FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- referral_signups
DROP POLICY IF EXISTS "Users can view own referral signups as referrer" ON public.referral_signups;
DROP POLICY IF EXISTS "Users can view own signup as referee" ON public.referral_signups;

CREATE POLICY "Users can view own referral signups as referrer" ON public.referral_signups FOR SELECT TO authenticated USING (referrer_id = (SELECT auth.uid()));
CREATE POLICY "Users can view own signup as referee" ON public.referral_signups FOR SELECT TO authenticated USING (referee_id = (SELECT auth.uid()));

-- referral_rewards
DROP POLICY IF EXISTS "Users can view own rewards" ON public.referral_rewards;
CREATE POLICY "Users can view own rewards" ON public.referral_rewards FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- user_purchase_history
DROP POLICY IF EXISTS "Users can view own purchase history" ON public.user_purchase_history;
CREATE POLICY "Users can view own purchase history" ON public.user_purchase_history FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- manual_payment_submissions
DROP POLICY IF EXISTS "Users can view own submissions" ON public.manual_payment_submissions;
DROP POLICY IF EXISTS "Users can create own submissions" ON public.manual_payment_submissions;

CREATE POLICY "Users can view own submissions" ON public.manual_payment_submissions FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users can create own submissions" ON public.manual_payment_submissions FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));

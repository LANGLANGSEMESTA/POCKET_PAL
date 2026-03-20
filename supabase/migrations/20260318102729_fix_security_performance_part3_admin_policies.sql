/*
  # Fix Security and Performance - Part 3: Admin RLS Optimization

  1. Optimize Admin-Related RLS Policies
    - Wrap admin checks in SELECT for better performance
*/

-- admin_users
DROP POLICY IF EXISTS "Admins can create new admins" ON public.admin_users;
DROP POLICY IF EXISTS "Users can check own admin status" ON public.admin_users;

CREATE POLICY "Admins can create new admins" ON public.admin_users FOR INSERT TO authenticated 
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "Users can check own admin status" ON public.admin_users FOR SELECT TO authenticated 
  USING (user_id = (SELECT auth.uid()));

-- questions
DROP POLICY IF EXISTS "Admins can manage all questions" ON public.questions;
CREATE POLICY "Admins can manage all questions" ON public.questions FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())));

-- question_sets
DROP POLICY IF EXISTS "Admins can manage all question sets" ON public.question_sets;
CREATE POLICY "Admins can manage all question sets" ON public.question_sets FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())));

-- badges
DROP POLICY IF EXISTS "Admins can manage badges" ON public.badges;
CREATE POLICY "Admins can manage badges" ON public.badges FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())));

-- announcements
DROP POLICY IF EXISTS "Users can view active announcements for their audience" ON public.announcements;
DROP POLICY IF EXISTS "Admins can manage announcements" ON public.announcements;

CREATE POLICY "Users can view active announcements for their audience" ON public.announcements FOR SELECT TO authenticated
  USING (is_active = true AND (expires_at IS NULL OR current_timestamp < expires_at) AND 
    (target_audience = 'all' OR 
     (target_audience = 'students' AND NOT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid()))) OR 
     (target_audience = 'admins' AND EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())))));

CREATE POLICY "Admins can manage announcements" ON public.announcements FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())));

-- user_activity_logs admin view
DROP POLICY IF EXISTS "Admins can view all activity logs" ON public.user_activity_logs;
CREATE POLICY "Admins can view all activity logs" ON public.user_activity_logs FOR SELECT TO authenticated 
  USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())));

-- topic_mastery admin view
DROP POLICY IF EXISTS "Admins can view all mastery data" ON public.topic_mastery;
CREATE POLICY "Admins can view all mastery data" ON public.topic_mastery FOR SELECT TO authenticated 
  USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())));

-- report_exports
DROP POLICY IF EXISTS "Admins can view own report exports" ON public.report_exports;
DROP POLICY IF EXISTS "Admins can create report exports" ON public.report_exports;

CREATE POLICY "Admins can view own report exports" ON public.report_exports FOR SELECT TO authenticated 
  USING (generated_by = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "Admins can create report exports" ON public.report_exports FOR INSERT TO authenticated 
  WITH CHECK (generated_by = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())));

-- xp_activities admin view
DROP POLICY IF EXISTS "Admins can view all xp activities" ON public.xp_activities;
CREATE POLICY "Admins can view all xp activities" ON public.xp_activities FOR SELECT TO authenticated 
  USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())));

-- referral_rewards admin view
DROP POLICY IF EXISTS "Admins can view all rewards" ON public.referral_rewards;
CREATE POLICY "Admins can view all rewards" ON public.referral_rewards FOR SELECT TO authenticated 
  USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())));

-- user_purchase_history admin view
DROP POLICY IF EXISTS "Admins can view all purchase history" ON public.user_purchase_history;
CREATE POLICY "Admins can view all purchase history" ON public.user_purchase_history FOR SELECT TO authenticated 
  USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())));

-- manual_payment_submissions admin policies
DROP POLICY IF EXISTS "Admins can view all submissions" ON public.manual_payment_submissions;
DROP POLICY IF EXISTS "Admins can update submissions" ON public.manual_payment_submissions;

CREATE POLICY "Admins can view all submissions" ON public.manual_payment_submissions FOR SELECT TO authenticated 
  USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "Admins can update submissions" ON public.manual_payment_submissions FOR UPDATE TO authenticated 
  USING (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid()))) 
  WITH CHECK (EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid())));

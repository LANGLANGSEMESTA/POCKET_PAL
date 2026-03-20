/*
  # Fix Security and Performance - Part 4: Function Security & RLS Cleanup

  1. Fix Function Search Paths
    - Set secure search paths to prevent SQL injection
  
  2. Remove Insecure 'Always True' RLS Policies
    - System operations should use service role, not bypass RLS
*/

-- =====================================================
-- Fix Function Search Paths (Security)
-- =====================================================

ALTER FUNCTION public.validate_sequential_purchase SET search_path = public, pg_temp;
ALTER FUNCTION public.calculate_xp_to_next_level SET search_path = public, pg_temp;
ALTER FUNCTION public.update_user_gamification_stats SET search_path = public, pg_temp;
ALTER FUNCTION public.initialize_user_gamification SET search_path = public, pg_temp;
ALTER FUNCTION public.create_user_referral_code SET search_path = public, pg_temp;
ALTER FUNCTION public.generate_referral_code SET search_path = public, pg_temp;
ALTER FUNCTION public.process_referral_purchase SET search_path = public, pg_temp;
ALTER FUNCTION public.get_user_rank SET search_path = public, pg_temp;
ALTER FUNCTION public.get_leaderboard SET search_path = public, pg_temp;
ALTER FUNCTION public.is_admin SET search_path = public, pg_temp;
ALTER FUNCTION public.calculate_level_from_xp SET search_path = public, pg_temp;
ALTER FUNCTION public.approve_manual_payment SET search_path = public, pg_temp;
ALTER FUNCTION public.reject_manual_payment SET search_path = public, pg_temp;

-- =====================================================
-- Remove Insecure 'Always True' RLS Policies
-- =====================================================

-- These policies had WITH CHECK (true) which bypasses RLS security
-- System operations should use service_role instead

DROP POLICY IF EXISTS "System can create notifications" ON public.notifications;
DROP POLICY IF EXISTS "System can create rewards" ON public.referral_rewards;
DROP POLICY IF EXISTS "System can create referral signups" ON public.referral_signups;
DROP POLICY IF EXISTS "System can update referral signups" ON public.referral_signups;
DROP POLICY IF EXISTS "System can create activity logs" ON public.user_activity_logs;
DROP POLICY IF EXISTS "System can award badges" ON public.user_badges;
DROP POLICY IF EXISTS "System can create purchase records" ON public.user_purchase_history;
DROP POLICY IF EXISTS "System can create xp activities" ON public.xp_activities;

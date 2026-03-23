/*
  # Fix Always-True RLS INSERT Policies

  ## Summary
  The following INSERT policies had WITH CHECK clauses that were always true,
  effectively bypassing row-level security for authenticated users.
  These are system-level insert operations (notifications, activity logs, badges, xp)
  that should be restricted to service_role only, since they are triggered by
  server-side logic rather than direct user actions.

  ## Changes
  - notifications: "System can create notifications" - restrict to service_role
  - user_activity_logs: "System can create activity logs" - restrict to service_role
  - user_badges: "System can award badges" - restrict to service_role
  - xp_activities: "System can create xp activities" - restrict to service_role

  ## Security Improvement
  By assigning these policies to the service_role instead of authenticated,
  only server-side code with the service role key can insert these records,
  preventing any authenticated user from injecting fake notifications, logs,
  badges, or XP activities.
*/

-- notifications
DROP POLICY IF EXISTS "System can create notifications" ON public.notifications;
CREATE POLICY "System can create notifications"
  ON public.notifications FOR INSERT
  TO service_role
  WITH CHECK (true);

-- user_activity_logs
DROP POLICY IF EXISTS "System can create activity logs" ON public.user_activity_logs;
CREATE POLICY "System can create activity logs"
  ON public.user_activity_logs FOR INSERT
  TO service_role
  WITH CHECK (true);

-- user_badges
DROP POLICY IF EXISTS "System can award badges" ON public.user_badges;
CREATE POLICY "System can award badges"
  ON public.user_badges FOR INSERT
  TO service_role
  WITH CHECK (true);

-- xp_activities
DROP POLICY IF EXISTS "System can create xp activities" ON public.xp_activities;
CREATE POLICY "System can create xp activities"
  ON public.xp_activities FOR INSERT
  TO service_role
  WITH CHECK (true);

/*
  # Fix Unindexed Foreign Keys

  ## Summary
  Adds covering indexes for all foreign key columns that were missing indexes.
  This improves query performance for JOIN operations and foreign key constraint checks.

  ## New Indexes
  1. `exam_sessions.user_id` - for user session lookups
  2. `notifications.user_id` - for user notification lookups
  3. `payment_records.user_id` - for user payment lookups
  4. `subscription_renewals.user_id` - for user renewal lookups
  5. `user_activity_logs.user_id` - for user activity lookups
  6. `user_answers.session_id` - for session answer lookups
  7. `user_answers.user_id` - for user answer lookups
  8. `user_badges.badge_id` - for badge lookups
  9. `user_set_access.set_id` - for set access lookups
  10. `user_set_access.subscription_id` - for subscription access lookups
  11. `xp_activities.user_id` - for user XP activity lookups
*/

CREATE INDEX IF NOT EXISTS idx_exam_sessions_user_id ON public.exam_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_records_user_id ON public.payment_records(user_id);
CREATE INDEX IF NOT EXISTS idx_subscription_renewals_user_id ON public.subscription_renewals(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_user_id ON public.user_activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_user_answers_session_id ON public.user_answers(session_id);
CREATE INDEX IF NOT EXISTS idx_user_answers_user_id ON public.user_answers(user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_badge_id ON public.user_badges(badge_id);
CREATE INDEX IF NOT EXISTS idx_user_set_access_set_id ON public.user_set_access(set_id);
CREATE INDEX IF NOT EXISTS idx_user_set_access_subscription_id ON public.user_set_access(subscription_id);
CREATE INDEX IF NOT EXISTS idx_xp_activities_user_id ON public.xp_activities(user_id);

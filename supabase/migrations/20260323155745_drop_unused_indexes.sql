/*
  # Drop Unused Indexes

  ## Summary
  Removes indexes that have never been used according to Supabase's index usage statistics.
  Unused indexes waste storage space and slow down write operations (INSERT/UPDATE/DELETE)
  without providing any query performance benefit.

  ## Dropped Indexes
  1. `idx_user_answers_question_id` on user_answers
  2. `idx_user_subscriptions_package_id` on user_subscriptions
  3. `idx_admin_users_created_by` on admin_users
  4. `idx_announcements_created_by` on announcements
  5. `idx_exam_sessions_set_id` on exam_sessions
  6. `idx_mistake_library_question_id` on mistake_library
  7. `idx_payment_records_set_id` on payment_records
  8. `idx_promo_coupons_created_by` on promo_coupons
  9. `idx_report_exports_generated_by` on report_exports
  10. `idx_subscription_renewals_payment_record_id` on subscription_renewals
  11. `idx_subscription_renewals_user_subscription_id` on subscription_renewals
*/

DROP INDEX IF EXISTS public.idx_user_answers_question_id;
DROP INDEX IF EXISTS public.idx_user_subscriptions_package_id;
DROP INDEX IF EXISTS public.idx_admin_users_created_by;
DROP INDEX IF EXISTS public.idx_announcements_created_by;
DROP INDEX IF EXISTS public.idx_exam_sessions_set_id;
DROP INDEX IF EXISTS public.idx_mistake_library_question_id;
DROP INDEX IF EXISTS public.idx_payment_records_set_id;
DROP INDEX IF EXISTS public.idx_promo_coupons_created_by;
DROP INDEX IF EXISTS public.idx_report_exports_generated_by;
DROP INDEX IF EXISTS public.idx_subscription_renewals_payment_record_id;
DROP INDEX IF EXISTS public.idx_subscription_renewals_user_subscription_id;

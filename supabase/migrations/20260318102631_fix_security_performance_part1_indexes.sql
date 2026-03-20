/*
  # Fix Security and Performance - Part 1: Indexes

  1. Add Missing Foreign Key Indexes
    - Improves query performance for all foreign key relationships
    - Prevents table scans on JOIN operations
*/

CREATE INDEX IF NOT EXISTS idx_admin_users_created_by ON public.admin_users(created_by);
CREATE INDEX IF NOT EXISTS idx_announcements_created_by ON public.announcements(created_by);
CREATE INDEX IF NOT EXISTS idx_exam_sessions_set_id ON public.exam_sessions(set_id);
CREATE INDEX IF NOT EXISTS idx_manual_payment_verified_by ON public.manual_payment_submissions(verified_by);
CREATE INDEX IF NOT EXISTS idx_mistake_library_question_id ON public.mistake_library(question_id);
CREATE INDEX IF NOT EXISTS idx_payment_records_set_id ON public.payment_records(set_id);
CREATE INDEX IF NOT EXISTS idx_referral_rewards_set_id ON public.referral_rewards(set_id);
CREATE INDEX IF NOT EXISTS idx_referral_rewards_triggered_by ON public.referral_rewards(triggered_by_referee_id);
CREATE INDEX IF NOT EXISTS idx_report_exports_generated_by ON public.report_exports(generated_by);
CREATE INDEX IF NOT EXISTS idx_user_answers_question_id ON public.user_answers(question_id);
CREATE INDEX IF NOT EXISTS idx_user_purchase_history_payment_id ON public.user_purchase_history(payment_record_id);
CREATE INDEX IF NOT EXISTS idx_user_purchase_history_set_id ON public.user_purchase_history(set_id);

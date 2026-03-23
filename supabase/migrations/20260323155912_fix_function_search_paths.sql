/*
  # Fix Function Search Path Mutable Security Issue

  ## Summary
  Adds SET search_path = '' to all functions that had a mutable search_path.
  This prevents potential search_path injection attacks where a malicious user
  could create objects in a schema that gets searched before public, potentially
  hijacking function calls.

  ## Functions Fixed
  All public functions now have an explicit, immutable search_path set to empty string,
  and all table references are fully qualified with the schema name.
*/

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_promo_coupons_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.calculate_level_from_xp(xp integer)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $function$
BEGIN
  RETURN FLOOR(SQRT(xp::float / 100.0)) + 1;
END;
$function$;

CREATE OR REPLACE FUNCTION public.calculate_xp_to_next_level(current_level integer)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $function$
DECLARE
  current_level_xp integer;
  next_level_xp integer;
BEGIN
  current_level_xp := ((current_level - 1) * (current_level - 1)) * 100;
  next_level_xp := (current_level * current_level) * 100;
  RETURN next_level_xp - current_level_xp;
END;
$function$;

CREATE OR REPLACE FUNCTION public.check_subscription_expiry()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  IF NEW.expires_at IS NOT NULL AND NEW.expires_at < now() AND NEW.status = 'active' THEN
    NEW.status := 'expired';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.has_any_admins()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  RETURN EXISTS (SELECT 1 FROM public.admin_users LIMIT 1);
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_admin(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE public.admin_users.user_id = $1
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.auto_grant_admin_to_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF NEW.email = 'irsanwu@gmail.com' THEN
    INSERT INTO public.admin_users (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.initialize_user_gamification()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  INSERT INTO public.user_gamification (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.learning_streaks (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_user_gamification_stats()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
DECLARE
  new_level integer;
  xp_for_next integer;
BEGIN
  new_level := public.calculate_level_from_xp(NEW.total_xp);
  xp_for_next := public.calculate_xp_to_next_level(new_level);

  IF NEW.total_questions_answered > 0 THEN
    NEW.accuracy_rate := (NEW.total_correct_answers::decimal / NEW.total_questions_answered::decimal) * 100;
  ELSE
    NEW.accuracy_rate := 0;
  END IF;

  NEW.level := new_level;
  NEW.xp_to_next_level := xp_for_next;
  NEW.updated_at := now();

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  has_admins boolean;
BEGIN
  INSERT INTO public.user_profiles (
    id, email, full_name, timezone, email_notifications,
    daily_study_minutes, preferred_language, avatar_status, created_at, updated_at
  )
  VALUES (
    NEW.id, NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'Asia/Jakarta', true, 30, 'en', 'none', NOW(), NOW()
  )
  ON CONFLICT (id) DO NOTHING;

  SELECT public.has_any_admins() INTO has_admins;

  IF NEW.email = 'irsanwu@gmail.com' OR NOT has_admins THEN
    INSERT INTO public.admin_users (user_id, created_at)
    VALUES (NEW.id, NOW())
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_subscription_purchase(
  p_user_id uuid,
  p_package_id uuid,
  p_set_id uuid,
  p_amount_paid numeric,
  p_payment_record_id uuid DEFAULT NULL::uuid
)
RETURNS uuid
LANGUAGE plpgsql
SET search_path = ''
AS $function$
DECLARE
  v_package public.subscription_packages;
  v_subscription public.user_subscriptions;
  v_new_expiry timestamptz;
  v_renewal_id uuid;
BEGIN
  SELECT * INTO v_package FROM public.subscription_packages WHERE id = p_package_id;

  IF v_package IS NULL THEN
    RAISE EXCEPTION 'Package not found';
  END IF;

  SELECT * INTO v_subscription
  FROM public.user_subscriptions
  WHERE user_id = p_user_id
  AND package_id = p_package_id
  AND status = 'active'
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_package.duration_days IS NULL THEN
    v_new_expiry := NULL;
  ELSIF v_subscription.id IS NOT NULL AND v_subscription.expires_at IS NOT NULL AND v_subscription.expires_at > now() THEN
    v_new_expiry := v_subscription.expires_at + (v_package.duration_days || ' days')::interval;
  ELSE
    v_new_expiry := now() + (v_package.duration_days || ' days')::interval;
  END IF;

  IF v_subscription.id IS NULL THEN
    INSERT INTO public.user_subscriptions (
      user_id, package_id, expires_at, sets_purchased, sets_remaining, total_paid, last_payment_at
    ) VALUES (
      p_user_id, p_package_id, v_new_expiry, 1,
      CASE WHEN v_package.set_count IS NOT NULL THEN v_package.set_count - 1 ELSE NULL END,
      p_amount_paid, now()
    ) RETURNING * INTO v_subscription;
  ELSE
    UPDATE public.user_subscriptions SET
      expires_at = v_new_expiry,
      sets_purchased = sets_purchased + 1,
      sets_remaining = CASE WHEN sets_remaining IS NOT NULL THEN sets_remaining - 1 ELSE NULL END,
      total_paid = total_paid + p_amount_paid,
      last_payment_at = now(),
      updated_at = now()
    WHERE id = v_subscription.id
    RETURNING * INTO v_subscription;
  END IF;

  INSERT INTO public.subscription_renewals (
    user_subscription_id, user_id, renewed_from, renewed_to, sets_added, amount_paid, payment_record_id
  ) VALUES (
    v_subscription.id, p_user_id,
    CASE WHEN v_subscription.expires_at IS NOT NULL THEN v_subscription.expires_at - (v_package.duration_days || ' days')::interval ELSE NULL END,
    v_new_expiry, 1, p_amount_paid, p_payment_record_id
  ) RETURNING id INTO v_renewal_id;

  INSERT INTO public.user_set_access (user_id, set_id, subscription_id, expires_at, purchased_at)
  VALUES (p_user_id, p_set_id, v_subscription.id, v_new_expiry, now())
  ON CONFLICT (user_id, set_id)
  DO UPDATE SET
    subscription_id = v_subscription.id,
    expires_at = v_new_expiry,
    updated_at = now();

  RETURN v_subscription.id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_user_rank(p_session_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  user_rank integer;
  user_score numeric;
BEGIN
  SELECT score_percentage INTO user_score
  FROM public.exam_sessions
  WHERE id = p_session_id AND completed = true;

  SELECT COUNT(*) + 1 INTO user_rank
  FROM (
    SELECT DISTINCT ON (user_id) score_percentage, submitted_at
    FROM public.exam_sessions
    WHERE completed = true
    ORDER BY user_id, score_percentage DESC, submitted_at ASC
  ) AS best_scores
  WHERE score_percentage > user_score
  OR (score_percentage = user_score AND submitted_at < (SELECT submitted_at FROM public.exam_sessions WHERE id = p_session_id));

  RETURN user_rank;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_leaderboard(limit_count integer DEFAULT 10)
RETURNS TABLE(user_id uuid, display_name text, score_percentage numeric, submitted_at timestamp with time zone, rank integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  RETURN QUERY
  SELECT
    t.user_id,
    t.display_name,
    t.score_percentage,
    t.submitted_at,
    ROW_NUMBER() OVER (ORDER BY t.score_percentage DESC, t.submitted_at ASC)::integer as rank
  FROM (
    SELECT DISTINCT ON (es.user_id)
      es.user_id,
      COALESCE(es.display_name, SPLIT_PART(up.email, '@', 1)) as display_name,
      es.score_percentage,
      es.submitted_at
    FROM public.exam_sessions es
    LEFT JOIN public.user_profiles up ON es.user_id = up.id
    WHERE es.completed = true
    ORDER BY es.user_id, es.score_percentage DESC, es.submitted_at ASC
  ) t
  ORDER BY t.score_percentage DESC, t.submitted_at ASC
  LIMIT limit_count;
END;
$function$;

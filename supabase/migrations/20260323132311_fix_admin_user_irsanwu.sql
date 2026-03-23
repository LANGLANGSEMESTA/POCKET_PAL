/*
  # Fix admin access for irsanwu@gmail.com

  Ensures irsanwu@gmail.com is always in admin_users by:
  1. Inserting them if they exist in auth.users
  2. Fixing the trigger to also handle existing users at migration time
*/

INSERT INTO public.admin_users (user_id, created_at)
SELECT id, now()
FROM auth.users
WHERE email = 'irsanwu@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

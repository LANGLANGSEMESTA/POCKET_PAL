# Admin Access Setup Guide

## Method 1: Manual SQL Query (Recommended)

1. Log into your Supabase Dashboard at https://supabase.com/dashboard
2. Navigate to your project
3. Go to **SQL Editor** in the left sidebar
4. Run this query (replace with your email):

```sql
-- Replace 'your-email@example.com' with your actual email address
INSERT INTO admin_users (user_id)
SELECT id FROM auth.users
WHERE email = 'your-email@example.com'
ON CONFLICT (user_id) DO NOTHING;
```

5. Refresh your application and log in
6. You should now have admin access

## Method 2: Check Your Current User ID

If you're already logged in and need to find your user ID:

1. Open Browser DevTools (F12)
2. Go to Console
3. Paste this code:

```javascript
const { data: { user } } = await supabase.auth.getUser();
console.log('Your User ID:', user?.id);
console.log('Your Email:', user?.email);
```

4. Copy your User ID
5. Run this in Supabase SQL Editor:

```sql
-- Replace 'your-user-id-here' with the actual UUID
INSERT INTO admin_users (user_id)
VALUES ('your-user-id-here')
ON CONFLICT (user_id) DO NOTHING;
```

## Method 3: Make First User Auto-Admin (Development Only)

For development purposes, you can create a database function that automatically makes the first user an admin. However, this should be removed in production.

## Verifying Admin Access

After running the SQL query:

1. Log out and log back in
2. Navigate to Admin Panel from the dashboard
3. You should see the full admin interface

## Troubleshooting

### "Access Denied" Error
- Verify the user exists in `auth.users` table
- Check that the email matches exactly (case-sensitive)
- Make sure you're logged in with the correct account
- Clear browser cache and cookies, then log in again

### "Database Error"
- Check your Supabase connection in `.env` file
- Verify your Supabase project is active
- Check the Supabase Dashboard for any issues

### Need to Add Multiple Admins?

```sql
-- Add multiple admins at once
INSERT INTO admin_users (user_id)
SELECT id FROM auth.users
WHERE email IN (
  'admin1@example.com',
  'admin2@example.com',
  'admin3@example.com'
)
ON CONFLICT (user_id) DO NOTHING;
```

## Security Notes

- Only grant admin access to trusted users
- Use strong passwords for admin accounts
- Regularly audit admin_users table
- Consider implementing admin activity logging

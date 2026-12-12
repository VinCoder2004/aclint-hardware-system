# IronStock customer/staff access fix

## What was fixed

- The outer `/admin` route now allows only `admin`, `cashier`, and `inventory` profiles.
- A `customer` profile is redirected out of the staff console, even when opening `/admin` directly.
- The staff login page no longer redirects every authenticated account to `/admin`; customer accounts receive a clear access-denied message instead.
- The admin layout no longer silently treats a missing role as `cashier`.
- Route guards wait for the signed-in user's own profile and fail closed when that profile is missing, unreadable, or inactive.
- The new SQL migration repairs older customer registrations that were mistakenly assigned `cashier`, but only when their Supabase Auth metadata explicitly says `requested_role = customer`.

## Apply the fix

1. Back up the Supabase project.
2. In Supabase SQL Editor, run `supabase/customer-role-and-staff-guard-fix.sql` once.
3. Replace the local project source with this updated project ZIP, but keep your existing `.env` file.
4. Run `npm install` and `npm run dev`.
5. Sign out of the customer account in the Staff Portal, or use a private/incognito browser window.
6. Try opening `/admin` while signed in as a customer. It should return to the storefront and never show staff navigation or the dashboard.
7. Sign in with a genuine admin/cashier/inventory account and verify its permitted modules still work.

## Verify the customer role in Supabase

Run this query, replacing the email:

```sql
select
  u.email,
  p.role,
  p.is_active,
  u.raw_user_meta_data->>'requested_role' as requested_role
from auth.users u
left join public.profiles p on p.id = u.id
where lower(u.email) = lower('customer@example.com');
```

For a customer registration, `role` and `requested_role` should both be `customer`. If `requested_role` is not `customer`, that account was not created by the current customer registration flow and should be reviewed before manually changing its role.

Do not grant customer accounts staff roles, and do not disable RLS to make the UI work. Front-end route protection and Supabase RLS are separate required layers.

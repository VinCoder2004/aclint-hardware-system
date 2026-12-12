-- IronStock: customer accounts must never authenticate to the staff portal.
-- Back up your database before running this migration.
-- This migration does NOT alter products, inventory, customer records, or order contents.

begin;

-- Public self-signups are customer accounts. The staff Edge Function explicitly
-- assigns admin/cashier/inventory after provisioning the Auth account.
alter table public.profiles alter column role set default 'customer';

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    'customer'
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- Repair legacy customer registrations accidentally assigned the default Cashier role.
-- Only records marked as customer signups, or accounts already linked to customer orders,
-- are changed. Existing legitimate staff accounts are left alone.
update public.profiles as p
set role = 'customer', updated_at = now()
from auth.users as u
where u.id = p.id
  and p.role = 'cashier'
  and (
    u.raw_user_meta_data->>'requested_role' = 'customer'
    or exists (
      select 1
      from public.orders as o
      where o.user_id = u.id
    )
  );

commit;

-- VERIFICATION: inspect customer-tagged accounts and their authoritative database roles.
select
  p.id,
  p.email,
  p.role,
  p.is_active,
  u.raw_user_meta_data->>'requested_role' as signup_requested_role
from public.profiles as p
join auth.users as u on u.id = p.id
where u.raw_user_meta_data->>'requested_role' = 'customer'
   or p.role = 'customer'
order by p.created_at desc;

-- If a legacy customer account has no requested_role metadata and has never placed an order,
-- manually correct ONLY that known account by email (replace the example email, then run):
-- update public.profiles
-- set role = 'customer', updated_at = now()
-- where lower(email) = lower('CUSTOMER_EMAIL_HERE')
--   and role = 'cashier';

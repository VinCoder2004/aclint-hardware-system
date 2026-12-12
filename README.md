# IronStock — Customer Storefront + Admin Console

A single Vite + React + Tailwind application connected to one Supabase project. Customers can browse products without signing in, then must register or sign in before checkout. Authorized staff use the protected admin console to manage products, customers, orders, inventory, reporting, and operator accounts.

## 1. Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
# cp .env.example .env

npm run dev
```

Open the local Vite URL printed in your terminal.

The app runs in **Demo Preview** mode when `.env` does not contain valid Supabase credentials. Demo records are clearly labeled and stored only in this browser's local storage. This mode is for reviewing the UI and user flow; it is not a shared or production database.

Demo admin portal: `/admin/login`. In Demo Preview mode, enter any email and password, or use the “Fill demo credentials” shortcut.

## 2. Connect the single Supabase project

1. Create one Supabase project for this IronStock application.
2. Open **Project Settings → API**.
3. Copy the Project URL and `anon` / publishable key into `.env`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

4. Restart `npm run dev` after editing `.env`.
5. In the Supabase SQL Editor, run `supabase/schema.sql` once.
6. (Optional) In a disposable/demo project only, run `supabase/seed_demo_catalog.sql` to insert sample products and opening stock. Do not run the demo seed in production.
7. Add your first administrator in **Authentication → Users → Add user**. Use a confirmed email and a strong password.
8. Promote that first account to Administrator in the SQL Editor (replace the email):

```sql
update public.profiles
set role = 'admin', is_active = true
where id = (
  select id from auth.users where email = 'admin@yourcompany.com'
);
```

9. Sign in at `/admin/login`. Add products and opening stock from Products.

Customer registration is available at `/account`; public self-registration can only request the `customer` role. Checkout calls the `place_customer_order` database function. It validates the authenticated customer, current product prices, and stock, creates/updates the customer record, records order items, and reserves stock in one database transaction.

## 3. Deploy operator provisioning function

The admin console creates staff accounts through a Supabase Edge Function so the service-role key never enters the browser.

Install / use the Supabase CLI, link this project, then deploy:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy create-user
```

Supabase supplies `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to the deployed function. Do not add the service-role key to any `VITE_` environment variable.

## 4. Main behavior

- **Public storefront:** Homepage, product catalog, category filters, product details, shopping cart, authenticated checkout, and order lookup.
- **Admin:** Dashboard, products, customer directory, order processing, inventory restock, reports, user management, and settings.
- **Order lifecycle:** Pending → Confirmed → Processing → Ready → Completed. Cancellation releases reserved stock. Mark an order Completed only after fulfillment and payment are verified.
- **Stock control:** Guest checkout validates stock and reserves ordered quantities server-side. Manual stock additions and adjustments are recorded through a database function with role checks.
- **Roles:** `admin`, `cashier`, `inventory`, and `customer`. Customers cannot enter any staff route. The route guards fail closed while the profile is loading or cannot be verified; Supabase RLS and secured functions also enforce access.
- **Customer identity:** Customer accounts are separate from staff accounts. Customer order data is scoped to the authenticated customer; order lookup also requires the order reference and matching account email.

## 5. Stack

- Vite + React
- Tailwind CSS + custom responsive design system
- React Router
- Lucide icons + Recharts
- Supabase Auth, PostgreSQL, RLS, RPC functions, and Edge Functions

## 6. Important production notes

- Configure Supabase Auth email/password security and your organization's password policy.
- Restrict the public catalog RPC and guest checkout RPC to the intended anonymous/visitor use cases; monitor abuse and add CAPTCHA / rate limiting before public production launch.
- Configure production CORS and allowed redirect URLs in Supabase Auth.
- Set up product image Storage and backups before uploading business-critical assets.
- Confirm tax, delivery charges, payment collection, invoice numbering, and local business requirements with the business. The current checkout intentionally submits an order request; it does not collect online card payments or calculate delivery fees.
- Review RLS policies and test each role using separate accounts before launch.


## Customer accounts and checkout

- Store browsing and cart are public. Checkout requires a Supabase-authenticated customer account.
- Customers use `/account` to sign in or register. The checkout route redirects unauthenticated visitors there and returns them to checkout after sign-in.
- New customer signups are assigned the `customer` role by the auth trigger. Staff sign-in remains at `/admin/login`; the customer storefront links to it discreetly in the footer as **Staff portal**.
- Run `supabase/customer-checkout-migration.sql` in the Supabase SQL Editor to upgrade an existing database. For a fresh database, `supabase/schema.sql` includes these changes. If customer accounts created before the role trigger fix were incorrectly assigned `cashier`, also run `supabase/customer-role-and-staff-guard-fix.sql` once.
- In Supabase Auth settings, configure the Site URL and allowed redirect URLs for your deployed storefront. If email confirmation is enabled, customers must confirm their email before checkout.
- Stock is reserved and deducted atomically when an authenticated customer successfully submits an order. The order is created as `pending`; cancelling it through the admin order-status RPC restores the reserved stock and records an inventory movement.


## Customer accounts and staff login security

Run `supabase/customer-staff-access-fix.sql` in the Supabase SQL Editor. All direct
customer registrations now receive the `customer` profile role by default. Staff
accounts must be created through the protected `create-user` Edge Function, which
explicitly assigns `admin`, `cashier`, or `inventory` after account creation.

The staff login now checks the authoritative `profiles.role` and active status.
Customer-marked accounts are signed out and rejected by the staff login. If an older
customer account has no `requested_role` metadata and has never placed an order, use
the commented one-account SQL correction at the end of the migration after replacing
the email with the exact customer account email.

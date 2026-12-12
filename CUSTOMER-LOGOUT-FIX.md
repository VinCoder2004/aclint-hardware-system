# Customer Logout Menu Update

This update adds an authenticated customer menu to the storefront header.

## Customer header behavior
- Signed-in customers see a **My account** control with their name/email.
- The account menu provides **Track an order** and **Log out**.
- Guests see a **Sign in** link.
- The existing **Staff portal** link remains separate from customer account access.

## Logout behavior
- Calls Supabase `auth.signOut()` when Supabase is configured.
- Preserves the current session and reports an error if Supabase sign-out fails.
- Clears local demo-account state in demo mode.
- Returns the customer to the storefront after successful logout.

No SQL migration is required for this UI/auth-session update.

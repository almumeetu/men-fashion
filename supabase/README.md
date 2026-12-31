# Supabase setup

1. In the Supabase SQL Editor, run `schema.sql`.
2. In Authentication, create and confirm an email/password user for the store administrator.
3. Add that user's UUID to `public.admin_users` from the SQL Editor:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users
   where lower(email) = lower('YOUR_ADMIN_EMAIL')
   on conflict (user_id) do nothing;
   ```

4. Copy the project URL and publishable (or legacy anon) key into `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SECRET_SERVICE_ROLE_KEY
   ```

5. In Vercel, open **Project Settings → Environment Variables** and add the
   same three values to the environment you are deploying (usually Production).
   Make sure the URL and keys belong to the same Supabase project where you
   created the admin user. Mark `SUPABASE_SERVICE_ROLE_KEY` as a secret and use
   it only in server-side code. Never give it a `NEXT_PUBLIC_` prefix or commit
   its value.
6. Redeploy after changing Vercel environment variables; they do not update an
   already-created deployment.
7. If `/admin` says the email or password is incorrect, confirm the user exists
   and is confirmed in **Supabase → Authentication → Users** for that same
   project, then run the `admin_users` SQL from step 3 again with that user's
   email. If it says the account does not have admin access, the user is not in
   `public.admin_users`.
8. Sign in at `/admin`, add a matching product category (the landing page currently
   displays Jacket, Hoodie, and Sweat Shirt categories), then add published products
   with at least one priced variant.

Products, catalog entries, orders, and store settings are stored in Supabase.
The `product-media` Storage bucket is created by `schema.sql` and is public for
image reads; uploads and changes require an authenticated admin account.

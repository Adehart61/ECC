# Supabase Security Rules

Always follow these when touching auth, database, or storage code.

## Keys

- `NEXT_PUBLIC_SUPABASE_URL` and the publishable/anon key are safe in the browser — RLS is what protects data.
- The service-role (secret) key bypasses RLS. Only read it from `process.env.SUPABASE_SERVICE_ROLE_KEY` (or your secret-key variable) in server-only code. Never prefix it with `NEXT_PUBLIC_`.
- Add `import 'server-only'` to any module that touches the service-role key.

## Auth checks

- On the server, trust `supabase.auth.getUser()` or `supabase.auth.getClaims()` — they validate the token. `getSession()` reads cookies without validation and must not gate access.
- Check auth inside every Server Action and route handler, not only in middleware/proxy. Middleware is a convenience redirect, not a security boundary.
- Authorization (can *this* user touch *this* row) belongs in RLS, not only in application code.

## Database

- `alter table ... enable row level security;` in the same migration that creates the table.
- A table with RLS enabled and no policies denies everything — that is the safe default; add policies deliberately.
- Views bypass RLS unless created `with (security_invoker = true)`.
- `security definer` functions run as their owner: put them in a non-exposed schema (e.g. `private`), set `search_path = ''`, and fully qualify names.

## Storage

- Buckets are private unless there is a specific reason to be public.
- Write policies on `storage.objects` scoped by `bucket_id` and folder (e.g. user ID as the first path segment).

## Never

- Disable RLS "temporarily" to make something work.
- Log tokens, cookies, or full user objects.
- Return raw Postgres error messages to the client.

---
name: supabase-rls
description: Write, review, and debug Supabase Row Level Security policies — per-user ownership, team/organization membership, public read, admin roles, and storage bucket policies, with performance-safe patterns. Use when creating tables, when queries return empty results unexpectedly, or when auditing data access.
---

# Supabase Row Level Security

## When to Use

- Creating any new table in the `public` schema.
- A query returns `[]` or a write fails silently even though rows exist.
- Adding sharing, teams, or admin access.
- Reviewing a schema before launch.

## How It Works

RLS adds a `WHERE` clause to every query based on the requester's JWT. `auth.uid()` is the signed-in user's ID; the `authenticated` and `anon` roles separate signed-in from anonymous requests. With RLS enabled and no matching policy, reads return no rows and writes are rejected.

### Rules for every policy

1. One policy per operation (`select`, `insert`, `update`, `delete`) — clearer than `for all`.
2. Always state the role: `to authenticated` or `to anon`.
3. Wrap auth functions in a subselect — `(select auth.uid())` — so Postgres evaluates them once per query, not per row.
4. `using` filters existing rows (select/update/delete); `with check` validates new values (insert/update). Updates usually need both.
5. Index every column referenced in a policy.

### Pattern 1: Owner-only rows

```sql
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  body text not null,
  created_at timestamptz not null default now()
);
create index notes_user_id_idx on public.notes (user_id);
alter table public.notes enable row level security;

create policy "notes: owner can read" on public.notes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "notes: owner can insert" on public.notes
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "notes: owner can update" on public.notes
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "notes: owner can delete" on public.notes
  for delete to authenticated using ((select auth.uid()) = user_id);
```

### Pattern 2: Team membership

Use a `security definer` helper so policies do not recurse through the membership table's own RLS.

```sql
create schema if not exists private;

create or replace function private.is_team_member(p_team_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.team_members
    where team_id = p_team_id and user_id = (select auth.uid())
  );
$$;

create policy "projects: members can read" on public.projects
  for select to authenticated using ((select private.is_team_member(team_id)));
```

Index `team_members (user_id, team_id)`.

### Pattern 3: Public read, owner write

```sql
create policy "posts: anyone can read published" on public.posts
  for select to anon, authenticated using (published = true);
create policy "posts: author can read own drafts" on public.posts
  for select to authenticated using ((select auth.uid()) = author_id);
```

Multiple permissive policies for the same operation are OR-ed together.

### Pattern 4: Admin role

Store roles in a table you control (e.g. `public.user_roles`), not in `user_metadata`, which users can edit themselves. Check it with a `security definer` helper as in Pattern 2.

### Pattern 5: Storage — files under the user's own folder

```sql
create policy "avatars: users manage own folder" on storage.objects
  for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
```

Upload paths then look like `${user.id}/avatar.png`.

## Debugging Empty Results

1. Is the request authenticated? Log `(await supabase.auth.getUser()).data.user?.id` on the server.
2. Test as that user in the SQL editor:

   ```sql
   begin;
   set local role authenticated;
   set local request.jwt.claims = '{"sub":"<user-uuid>"}';
   select * from public.notes;
   rollback;
   ```

3. Insert works but select returns nothing? You have an insert policy but no select policy — `.insert().select()` needs both.
4. List policies: `select * from pg_policies where tablename = 'notes';`

## Audit Checklist

- [ ] `select tablename from pg_tables where schemaname = 'public' and not rowsecurity;` returns no rows
- [ ] No policy uses `using (true)` for writes
- [ ] No policy reads `auth.jwt() -> 'user_metadata'` for authorization
- [ ] Every policy column is indexed
- [ ] Views use `security_invoker = true`
- [ ] Storage buckets private unless intentionally public

## Examples

- "Add a comments table where users edit their own comments and anyone signed in can read" → Pattern 1 for insert/update/delete, plus `for select to authenticated using (true)`.
- "Invite collaborators to a document" → `document_members` table + Pattern 2 helper.

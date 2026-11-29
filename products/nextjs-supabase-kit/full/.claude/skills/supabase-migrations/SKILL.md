---
name: supabase-migrations
description: Create, test, and ship Supabase database migrations with the Supabase CLI — new tables with RLS, safe column changes, data backfills, seed data, generated TypeScript types, and deploying to production. Use for any schema change.
---

# Supabase Migrations + Type Generation

## When to Use

- Adding or changing tables, columns, indexes, functions, or policies.
- Local DB and production have drifted.
- TypeScript types are out of date with the schema.

## How It Works

Migrations are timestamped SQL files in `supabase/migrations/`, applied in order. Local development runs a full Supabase stack in Docker. Production is updated with `db push`. **An applied migration is immutable** — fix mistakes with a new migration.

### Workflow

```bash
npx supabase start                         # once per session; needs Docker
npx supabase migration new add_projects    # creates supabase/migrations/<ts>_add_projects.sql
# write SQL in that file
npx supabase db reset                      # rebuild local DB: all migrations + seed.sql
npx supabase gen types typescript --local > src/types/database.types.ts
# test the app locally
npx supabase link --project-ref <ref>      # once per machine
npx supabase db push                       # apply pending migrations to the linked project
```

Prefer writing SQL by hand. If you changed the local DB through Studio, capture it with `npx supabase db diff -f <name>` and review the generated SQL before committing.

### New table template

```sql
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name text not null check (char_length(name) between 1 and 100),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_user_id_idx on public.projects (user_id);
alter table public.projects enable row level security;

-- policies: see the supabase-rls skill
create policy "projects: owner can read" on public.projects
  for select to authenticated using ((select auth.uid()) = user_id);
-- ...insert / update / delete

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function extensions.moddatetime (updated_at);
```

`moddatetime` needs `create extension if not exists moddatetime schema extensions;` once (in an earlier migration).

### Safe changes on tables with data

| Change | Safe approach |
|---|---|
| Add a required column | Add nullable → backfill → `set not null` (can be one migration for small tables) |
| Rename a column | Add new column, write both, migrate reads, drop old in a later release |
| Drop a column | Remove all code using it and deploy first, then drop |
| Add an index on a big table | `create index concurrently` in its own migration (cannot run inside a transaction) |
| Change a type | Add new column + backfill, or `alter column ... type ... using ...` for small tables |

### Seed data

`supabase/seed.sql` runs after migrations on `db reset`. Keep it local-only demo data. To create users in seed, insert into `auth.users` carefully or create them in tests via the admin API instead.

### Using generated types

```ts
// src/lib/supabase/server.ts
import type { Database } from '@/types/database.types'
return createServerClient<Database>(url, key, { cookies: { /* ... */ } })
```

```ts
import type { Tables, TablesInsert } from '@/types/database.types'
type Project = Tables<'projects'>
type NewProject = TablesInsert<'projects'>
```

Regenerate types in the same commit as the migration. Against a remote project: `npx supabase gen types typescript --project-id <ref>`.

## Pre-push Checklist

- [ ] `db reset` succeeds from scratch
- [ ] Every new table has RLS + policies + indexes on policy/foreign-key columns
- [ ] No edits to previously applied migration files
- [ ] Types regenerated and app builds
- [ ] Destructive steps (drop/rename) follow the expand → migrate → contract order

## Examples

- "Add a `status` enum to projects" → migration with `create type project_status as enum (...)`, `add column status project_status not null default 'active'`, regen types.
- "Prod and local disagree" → `npx supabase migration list` to compare, then `npx supabase db pull` to capture remote changes into a new migration.

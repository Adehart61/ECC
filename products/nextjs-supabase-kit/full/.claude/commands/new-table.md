---
description: Create a new Supabase table with migration, RLS policies, indexes, and regenerated TypeScript types.
argument-hint: <table name and what it stores, who can access it>
---

# New Table

Create a database table for: $ARGUMENTS

1. Use the **migration-planner** agent to design the table following existing conventions in `supabase/migrations/`. If access rules are not stated, ask: who can read, create, update, delete?
2. The migration must include `enable row level security`, one policy per operation, and indexes on foreign-key and policy columns (see the **supabase-rls** skill).
3. Run `npx supabase db reset` if Docker is available, then regenerate types:
   `npx supabase gen types typescript --local > src/types/database.types.ts`
4. Add a server-only data module in `src/lib/data/` with list/get functions (see **supabase-data-layer**).
5. Report: migration path, access matrix, commands run with results, and what is left to build.

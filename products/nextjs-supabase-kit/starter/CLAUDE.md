# CLAUDE.md

Project guidance for Claude Code. Fill in the bracketed parts, delete what does not apply.

## Project

[One or two sentences: what this app does and who uses it.]

## Stack

- **Framework**: Next.js (App Router), TypeScript, React Server Components by default
- **Backend**: Supabase (Postgres, Auth, Storage), accessed via `@supabase/ssr`
- **Styling**: [Tailwind / CSS Modules / ...]
- **Package manager**: [npm / pnpm / bun]

## Commands

```bash
[pnpm] dev                     # Next.js dev server
[pnpm] build && [pnpm] start   # production build
[pnpm] lint
npx supabase start             # local Supabase (Docker)
npx supabase db reset          # rebuild local DB from migrations + seed
npx supabase migration new <name>
npx supabase gen types typescript --local > src/types/database.types.ts
```

## Layout

```text
src/app/                  routes (App Router)
src/app/(auth)/           sign-in, sign-up, callback
src/lib/supabase/         server.ts, client.ts, middleware.ts — the ONLY place clients are created
src/types/database.types.ts   generated — never edit by hand
supabase/migrations/      SQL migrations — never edit one that has been applied
supabase/seed.sql         local seed data
```

## Non-negotiables

1. **Every table in `public` has RLS enabled** and explicit policies. No exceptions.
2. **Server code verifies the user with `supabase.auth.getUser()`** (or `getClaims()`), never `getSession()`.
3. **The service-role key never reaches the browser.** It is only used in route handlers, webhooks, or scripts — never in a file that has `'use client'` or is imported by one.
4. **Every Server Action authenticates and validates its input** — actions are public HTTP endpoints.
5. **Schema changes go through a new migration**, followed by regenerating types.
6. **Default to Server Components.** Add `'use client'` only for interactivity, and push it to the smallest leaf component.

## Conventions

- Data access lives in `src/lib/data/*.ts` (server-only), not inline in components.
- Mutations are Server Actions in `actions.ts` next to the route that uses them.
- Validate with Zod at every boundary (form input, route params, webhook payloads).
- Errors shown to users are generic; details go to server logs.

## Before saying a task is done

- `[pnpm] lint` and `[pnpm] build` pass
- New tables: RLS enabled, policies written, types regenerated
- No secrets or service-role usage added to client code

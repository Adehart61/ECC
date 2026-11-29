# Next.js + Supabase Claude Code Kit (Full) — Install

## Requirements

- [Claude Code](https://claude.com/claude-code)
- A Next.js (App Router) project using, or about to use, Supabase
- Node.js (for the file-protection hook)

## Install (2 minutes)

1. Unzip this kit.
2. Copy the `.claude/` folder into the root of your project. If you already have one, merge the folders. If you already have `.claude/settings.json`, merge the `hooks` section into it instead of overwriting.
3. Copy `CLAUDE.md` to your project root (or merge it into your existing one) and fill in the bracketed parts.
4. Restart Claude Code in the project.

Hidden folders: on macOS press `Cmd+Shift+.` in Finder to see `.claude/`; on Windows enable "Hidden items" in Explorer's View menu.

## Use it

- `/new-feature add team invitations` — schema, RLS, data layer, actions, UI, review
- `/new-table invoices owned by a user, readable by their team`
- `/security-audit` — RLS and key-leak audit with a prioritized fix list
- Ask for an agent directly: "Use the rls-auditor agent on this project"

Skills load automatically when relevant. Rules in `.claude/rules/` apply to every session.

## What's included

### Rules

- `supabase-security.md` — keys, auth checks, RLS, storage
- `nextjs-app-router.md` — server/client components, data, mutations

### Skills

- `supabase-ssr-auth` — complete @supabase/ssr auth setup and debugging
- `supabase-rls` — policy patterns, debugging, audit checklist
- `server-actions-forms` — secure, typed Server Actions and forms
- `supabase-migrations` — CLI workflow, safe schema changes, type generation
- `supabase-storage-uploads` — buckets, policies, signed URLs
- `supabase-data-layer` — query modules, joins, pagination, no waterfalls

### Agents

- `rls-auditor` — finds data-access holes with severity and fixes
- `nextjs-supabase-reviewer` — reviews diffs for security, boundaries, performance
- `migration-planner` — designs and writes migrations with RLS

### Commands

- `/new-feature`, `/new-table`, `/security-audit`

### Hook

- `protect-files` — blocks Claude from editing `.env` files and migrations already committed to git. Remove the `hooks` entry from `.claude/settings.json` to disable.

## License

See `LICENSE.md`.

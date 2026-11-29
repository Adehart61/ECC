# Next.js + Supabase Claude Code Kit — Install

## Requirements

- [Claude Code](https://claude.com/claude-code)
- A Next.js (App Router) project using, or about to use, Supabase

## Install (2 minutes)

1. Unzip this kit.
2. Copy the `.claude/` folder into the root of your project. If you already have one, merge the folders — files do not overlap with Claude Code defaults.
3. Copy `CLAUDE.md` to your project root (or merge it into your existing one) and fill in the bracketed parts.
4. Restart Claude Code in the project.

Hidden folders: on macOS press `Cmd+Shift+.` in Finder to see `.claude/`; on Windows enable "Hidden items" in Explorer's View menu.

## Use it

Skills load automatically when relevant. You can also ask directly:

- "Set up Supabase auth with the supabase-ssr-auth skill"
- "Use supabase-rls to write policies for my new `invoices` table"

Rules in `.claude/rules/` apply to every session.

## What's included

| File | Purpose |
|---|---|
| `CLAUDE.md` | Project template with stack conventions and non-negotiables |
| `.claude/rules/supabase-security.md` | Keys, auth checks, RLS, storage rules |
| `.claude/rules/nextjs-app-router.md` | Server/client components, data, mutations |
| `.claude/skills/supabase-ssr-auth` | Complete @supabase/ssr auth setup and debugging |
| `.claude/skills/supabase-rls` | RLS policy patterns, debugging, audit checklist |

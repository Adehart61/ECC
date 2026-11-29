---
description: Run a Supabase + Next.js security audit — RLS coverage, policy holes, key leaks, unauthenticated Server Actions — and produce a prioritized fix list.
---

# Security Audit

1. Run the **rls-auditor** agent over the whole project.
2. Additionally check:
   - `.env*` files are in `.gitignore` and no keys are committed: `git log -p -S "service_role" --all | head -50` and a grep for long `eyJ` / `sb_secret_` strings in tracked files.
   - Auth redirect URLs and site URL in the Supabase dashboard match production (ask the user to confirm; you cannot see the dashboard).
3. Present findings grouped by severity with file:line and the exact fix.
4. Ask the user which findings to fix, then fix them, re-run the relevant checks, and report results.

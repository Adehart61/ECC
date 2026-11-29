---
description: Pre-launch checklist for a Next.js + Supabase app — security audit, build, tests, env vars, auth URLs, billing webhooks, and performance — with a go/no-go summary.
---

# Ship Check

Run a launch-readiness review. Do the checks you can run; list the ones only the user can confirm.

## Automated

1. **Security:** run the **rls-auditor** agent. Any critical or high finding is a no-go.
2. **Build:** `npm run lint`, `npx tsc --noEmit`, `npm run build`.
3. **Tests:** unit tests and `npx playwright test` if configured.
4. **Migrations:** `npx supabase migration list` — every local migration pushed to the linked project?
5. **Env vars:** list every `process.env.*` used in the code; flag any missing from `.env.example`, and any `NEXT_PUBLIC_` variable that looks secret.
6. **Code review:** run **nextjs-supabase-reviewer** on changes since the last release tag, if there is one.

## Ask the user to confirm

- Supabase **Site URL** and **Redirect URLs** set to production domain
- Email templates and SMTP configured (default Supabase email is rate-limited)
- Production env vars set in hosting
- Stripe: live keys, production webhook endpoint + secret, Customer Portal configured
- Database backups / point-in-time recovery enabled on the Supabase plan
- Custom domain and HTTPS

## Output

```text
## Ship Check — <date>
Verdict: GO / NO-GO

Blockers
1. ...

Checks run
- rls-auditor: 0 critical, 1 high (see blockers)
- build: pass
- e2e: 14 passed

Needs your confirmation
- [ ] Redirect URLs ...
```

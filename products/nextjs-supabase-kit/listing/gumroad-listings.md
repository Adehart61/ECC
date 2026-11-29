# Gumroad Listings

Copy each block into Gumroad when creating the product. Upload the matching zip from `../upload/` and the cover/thumbnail from `./images/`.

---

## Product 1 — Free starter

**Name:** Next.js + Supabase Claude Code Starter (Free)

**Price:** $0+ (set "Pay what you want", minimum 0, suggested $5)

**Summary (one line):** Make Claude Code write Supabase auth and RLS correctly the first time.

**Description:**

Claude Code is fast, but on Next.js + Supabase projects it keeps making the same mistakes: trusting `getSession()` on the server, forgetting Row Level Security, leaking the service-role key into client code, and writing middleware that logs users out at random.

This free starter fixes that. Drop it into your project and Claude follows the patterns Supabase actually recommends.

**What's inside**

- `CLAUDE.md` template with stack conventions and six non-negotiable security rules
- Supabase security rules: keys, auth checks, RLS, storage
- Next.js App Router rules: server/client boundaries, data fetching, mutations
- **supabase-ssr-auth** skill: the complete `@supabase/ssr` setup (server, browser, and middleware clients, OAuth callback, protected routes) plus a table of common auth bugs
- **supabase-rls** skill: owner, team, public, admin, and storage policy patterns, a step-by-step guide to debugging empty query results, and a pre-launch audit checklist

Installs in 2 minutes: copy two items into your project root.

Want the full workflow, with Server Actions, migrations, storage, an RLS auditor agent, and `/new-feature`? See the Full kit.

**Receipt / thank-you message:**

Thanks for grabbing the starter! Unzip it, copy `.claude/` and `CLAUDE.md` into your project root, and restart Claude Code. The Full kit adds 4 more skills, 3 agents, 3 slash commands, and a file-protection hook. Starter owners can use code STARTER30 for 30% off.

---

## Product 2 — Full kit

**Name:** Next.js + Supabase Claude Code Kit

**Price:** $29

**Summary:** Skills, agents, and commands that make Claude Code ship secure Next.js + Supabase features end to end.

**Description:**

Type `/new-feature add team invitations` and Claude plans the feature, writes the migration with RLS policies, regenerates types, builds the data layer, Server Actions, and UI, then reviews its own diff for security holes before handing it back.

This kit packages the patterns that keep Next.js + Supabase apps secure and fast, so Claude Code follows them every time.

**Everything in the free starter, plus:**

Skills

- **server-actions-forms**: typed actions with auth checks, Zod validation, field errors, `useActionState`, revalidation
- **supabase-migrations**: the CLI workflow, safe changes to tables that already hold data, seed data, generated types
- **supabase-storage-uploads**: private buckets, per-user folder policies, signed upload and download URLs
- **supabase-data-layer**: server-only query modules, embedded joins, pagination, no waterfalls or N+1 queries

Agents

- **rls-auditor**: finds every way one user could read or change another user's data, with severity ratings and exact fixes
- **nextjs-supabase-reviewer**: reviews your diff for auth gaps, server/client leaks, caching bugs, and slow queries
- **migration-planner**: designs tables, constraints, indexes, and RLS that match your existing conventions

Slash commands

- `/new-feature`: schema → RLS → data → actions → UI → review
- `/new-table`: migration, policies, types, and a data module in one step
- `/security-audit`: a prioritized list of fixes

Safety hook

- Blocks Claude from editing `.env` files or migrations you've already committed

**Who it's for:** developers building SaaS, internal tools, or side projects on Next.js App Router + Supabase who use Claude Code.

**Not included:** an app template or boilerplate. This configures Claude Code for *your* project.

Lifetime access to the version you buy. Plain Markdown files, so you can read and edit everything.

**Receipt / thank-you message:**

Thanks! Unzip, copy `.claude/` and `CLAUDE.md` into your project root, restart Claude Code, and try `/security-audit` first. It's the fastest way to see what the kit catches. Upgrade to Pro any time for Stripe billing, E2E tests, Edge Functions, Realtime, and `/ship-check`.

---

## Product 3 — Pro kit

**Name:** Next.js + Supabase Claude Code Kit — Pro

**Price:** $79

**Summary:** The full kit plus Stripe subscriptions, Playwright E2E with RLS tests, Edge Functions, Realtime, `/ship-check`, and free updates.

**Description:**

Everything in the Full kit, plus the parts of a production SaaS that are easiest to get wrong:

- **stripe-subscriptions**: Checkout, Customer Portal, a signature-verified and idempotent webhook that syncs subscription state into Postgres, server-side price allowlists, and feature gating that users can't tamper with
- **playwright-supabase-e2e**: test users created through the admin API, sign-in saved once and reused, parallel-safe test data, and a regression test proving users can't see each other's rows, plus a CI outline
- **supabase-edge-functions**: functions that respect RLS, signed webhooks, database triggers, and scheduled jobs with secrets kept in Vault
- **supabase-realtime**: live updates, broadcast, and presence, with correct subscribe and cleanup in React
- `/ship-check`: a launch go/no-go review covering security, build, tests, migrations, env vars, and a checklist of dashboard settings to confirm

**Free updates**: whenever the kit is updated, you get the new version at no extra cost.

21 files total: 10 skills, 3 agents, 4 commands, 2 rule sets, 1 hook, and a `CLAUDE.md` template.

**Receipt / thank-you message:**

Thanks for going Pro! Unzip, copy `.claude/` and `CLAUDE.md` into your project root, restart Claude Code. Run `/ship-check` before every launch. Updates are emailed to you automatically through Gumroad.

---

## Gumroad settings checklist

- [ ] Discount code `STARTER30`: 30% off, applies to Full and Pro
- [ ] Each product: Category "Software Development" and tags `claude code`, `nextjs`, `supabase`, `ai coding`, `developer tools`
- [ ] Turn on "Allow customers to pay what they want" only for the starter
- [ ] Turn on Gumroad Discover so the products can appear in marketplace search
- [ ] Add the Full kit as an upsell on the starter's checkout, and Pro as an upsell on the Full kit (Checkout → Upsells)

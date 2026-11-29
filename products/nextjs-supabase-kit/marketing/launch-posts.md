# Launch Posts

Replace `<STARTER_LINK>` with your free starter's Gumroad link. Lead with the free kit everywhere. The upsell to Full/Pro happens on Gumroad's checkout and in the receipt email.

Post one per day, not all at once. Reply to every comment in the first few hours; that is what makes posts spread.

Read each subreddit's self-promotion rules before posting. Several only allow it on certain days or in a weekly thread.

---

## 1. r/Supabase

**Title:** I got tired of Claude Code writing insecure Supabase code, so I made a free rules + skills pack

**Body:**

Every time I used Claude Code on a Next.js + Supabase project it did at least one of these:

- trusted `getSession()` on the server
- created a table without RLS
- imported the service-role client into a file that ended up in the client bundle
- wrote middleware that randomly logged users out (code between `createServerClient` and `getUser()`)

So I wrote down the patterns from the Supabase docs as Claude Code rules and skills. Now it does auth the `@supabase/ssr` way, and it writes one RLS policy per operation with `(select auth.uid())` wrapped for performance.

It's free: two skills (SSR auth, RLS patterns plus how to debug empty results) and two rule files. Copy `.claude/` into your repo and you're set.

<STARTER_LINK>

Happy to hear what else it gets wrong for you. I'll add it.

---

## 2. r/nextjs

**Title:** Free Claude Code config for App Router + Supabase (auth, RLS, server/client boundaries)

**Body:**

If you use Claude Code with Next.js App Router and Supabase, this might save you some cleanup. It's a free `.claude/` folder with:

- rules for server/client component boundaries, data fetching without waterfalls, and Server Actions vs Route Handlers
- an auth skill covering the full `@supabase/ssr` setup, including `middleware.ts`/`proxy.ts` session refresh and an OAuth callback that isn't an open redirect
- an RLS skill

<STARTER_LINK>

There's also a paid version with `/new-feature` (schema → RLS → actions → UI → self-review) and an RLS auditor agent. The free one stands on its own, though.

---

## 3. r/ClaudeAI

**Title:** Sharing my Claude Code skills for Next.js + Supabase (free)

**Body:**

I've been building Claude Code skills for my stack and packaged the core of them up for free. The most useful part turned out to be a short `CLAUDE.md` section of "non-negotiables". Claude follows a numbered list of six hard rules much more reliably than long prose.

What's in it: an auth skill, an RLS skill, security rules, App Router rules, and a CLAUDE.md template. <STARTER_LINK>

Curious what others put in their CLAUDE.md for web projects.

---

## 4. X / Twitter thread

1/ Claude Code + Supabase keeps making the same 4 security mistakes. Here's what they are and a free fix 🧵

2/ Trusting `getSession()` on the server. It reads the cookie without validating it. Use `getUser()` or `getClaims()`.

3/ Tables without RLS. With RLS on and no policies, everything is denied, which is the safe default. With RLS off, anyone holding your anon key can read the table.

4/ The service-role key ending up in client code. One import chain is all it takes. Fix: `import 'server-only'` in any module that touches it.

5/ Middleware that logs people out at random. Don't put code between `createServerClient` and `auth.getUser()`, and return the response object you built.

6/ I turned all of this into Claude Code rules and skills so it gets these right by default. Free: <STARTER_LINK>

---

## 5. dev.to / Hashnode article (optional, best for long-term search traffic)

**Title:** 4 Supabase security mistakes AI coding tools keep making (and how to stop them)

Outline: expand each thread point into a section with the bad code, the fixed code, and why. End with "I packaged these as Claude Code rules: <STARTER_LINK>". About 1,000 words. Ask Claude to draft it from this outline.

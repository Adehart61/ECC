---
name: supabase-ssr-auth
description: Set up or fix Supabase Auth in a Next.js App Router app with @supabase/ssr — server/browser clients, session refresh in middleware (proxy), protected routes, sign-in/sign-up/sign-out, OAuth and email-confirmation callbacks. Use when adding auth, debugging logged-out-after-refresh bugs, or reviewing auth code.
---

# Supabase SSR Auth for Next.js

## When to Use

- Adding Supabase Auth to a Next.js App Router project.
- Users get logged out on refresh, or server and client disagree about who is signed in.
- Adding OAuth providers, magic links, or email confirmation.
- Reviewing auth code for security mistakes.

## How It Works

Supabase stores the session in cookies. Three clients share them:

| Client | File | Used in |
|---|---|---|
| Server client | `src/lib/supabase/server.ts` | Server Components, Server Actions, Route Handlers |
| Browser client | `src/lib/supabase/client.ts` | Client Components |
| Middleware client | `src/lib/supabase/middleware.ts` | `middleware.ts` (named `proxy.ts` in Next.js 16+) to refresh expiring tokens |

Server Components cannot write cookies, so the middleware/proxy refreshes the token on each request and writes the new cookies to the response.

### Step 1: Install and configure

```bash
npm install @supabase/supabase-js @supabase/ssr
```

`.env.local` (use whichever key name your Supabase project dashboard shows):

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...   # or NEXT_PUBLIC_SUPABASE_ANON_KEY on older projects
```

### Step 2: Server client

```ts
// src/lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options))
          } catch {
            // Called from a Server Component: safe to ignore when middleware refreshes sessions.
          }
        },
      },
    },
  )
}
```

### Step 3: Browser client

```ts
// src/lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  )
}
```

### Step 4: Session refresh in middleware / proxy

```ts
// src/lib/supabase/middleware.ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options))
        },
      },
    },
  )

  // Do not put code between createServerClient and getUser — it can cause random logouts.
  const { data: { user } } = await supabase.auth.getUser()

  const isAuthRoute = request.nextUrl.pathname.startsWith('/sign-in')
    || request.nextUrl.pathname.startsWith('/auth')
  if (!user && !isAuthRoute && request.nextUrl.pathname.startsWith('/app')) {
    const url = request.nextUrl.clone()
    url.pathname = '/sign-in'
    return NextResponse.redirect(url)
  }
  return response // must return this object so refreshed cookies reach the browser
}
```

```ts
// middleware.ts  (or proxy.ts, exporting `proxy`, on Next.js 16+)
import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
```

### Step 5: Protect pages and actions

```ts
// src/app/app/page.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function Dashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/sign-in')
  // ...
}
```

Repeat the `getUser()` check in every Server Action — middleware alone is not enough.

### Step 6: OAuth / email confirmation callback

```ts
// src/app/auth/callback/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/app'
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/app'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(`${origin}${safeNext}`)
  }
  return NextResponse.redirect(`${origin}/sign-in?error=callback`)
}
```

Add `<site-url>/auth/callback` to **Authentication → URL Configuration → Redirect URLs** in the Supabase dashboard.

## Common Bugs

| Symptom | Cause |
|---|---|
| Logged out after refresh | Middleware not running on that path, or not returning the `response` it built |
| Works locally, fails in prod | Missing redirect URL in Supabase dashboard, or env vars not set in hosting |
| User visible on client, `null` on server | Creating clients with `@supabase/supabase-js` directly instead of `@supabase/ssr` |
| Open redirect | Using `next` param without checking it starts with a single `/` |

## Examples

- "Add email + password sign-up with confirmation" → Steps 2–6, plus a sign-up Server Action calling `supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${origin}/auth/callback` } })`.
- "Add Google sign-in" → enable provider in dashboard, call `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })` from a Server Action, then `redirect(data.url)`.
- "Sign out" → Server Action calling `supabase.auth.signOut()` then `redirect('/')`.

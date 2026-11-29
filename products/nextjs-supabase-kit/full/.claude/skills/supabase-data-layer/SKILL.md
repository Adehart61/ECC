---
name: supabase-data-layer
description: Structure Supabase data access in Next.js App Router — server-only query modules, typed selects with joins, pagination, avoiding waterfalls and N+1 queries, request-level dedupe with React cache, and Suspense streaming. Use when building pages that read data or when pages are slow.
---

# Supabase Data Layer for Next.js

## When to Use

- Building a page that reads from Supabase.
- Pages are slow, or the same query runs several times per request.
- Queries are scattered across components.

## How It Works

Put reads in server-only modules under `src/lib/data/`. Server Components call them. Each function creates the request-scoped server client, so RLS applies as the signed-in user.

### Step 1: A data module

```ts
// src/lib/data/projects.ts
import 'server-only'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

export const getCurrentUser = cache(async () => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
})

export async function listProjects({ page = 1, pageSize = 20 } = {}) {
  const supabase = await createClient()
  const from = (page - 1) * pageSize
  const { data, error, count } = await supabase
    .from('projects')
    .select('id, name, created_at, owner:profiles(display_name)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, from + pageSize - 1)
  if (error) throw error
  return { projects: data, total: count ?? 0 }
}

export const getProject = cache(async (id: string) => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('projects')
    .select('*, tasks(id, title, done)')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data // null if missing OR not visible under RLS
})
```

`cache()` dedupes calls within one request — `generateMetadata` and the page can both call `getProject(id)` with one query.

### Step 2: Use it in a page

```tsx
// src/app/app/projects/[id]/page.tsx
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { getProject } from '@/lib/data/projects'

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const project = await getProject(id)
  if (!project) notFound()
  return (
    <>
      <h1>{project.name}</h1>
      <Suspense fallback={<p>Loading activity…</p>}>
        <Activity projectId={id} />
      </Suspense>
    </>
  )
}
```

### Avoid waterfalls

```ts
// Slow: sequential
const projects = await listProjects()
const stats = await getStats()

// Fast: parallel
const [projects, stats] = await Promise.all([listProjects(), getStats()])
```

### Avoid N+1

Use embedded selects (`tasks(id, title)`) instead of querying inside a `.map()`. Embedding needs a foreign key between the tables; for many-to-many go through the join table: `members:team_members(user:profiles(*))`.

### Select only what you render

`select('*')` on wide tables sends unused data to the server and, if passed as props, to the client. Name columns for list views.

### Counts and aggregates

`{ count: 'exact', head: true }` returns only the count. For heavier aggregates, create a Postgres function or a `security_invoker` view and call it with `.rpc()` or `.from(view)`.

## Checklist

- [ ] `import 'server-only'` in data modules
- [ ] Missing/unauthorized rows handled with `maybeSingle()` + `notFound()`
- [ ] Independent queries run in parallel
- [ ] No queries inside loops
- [ ] Slow sections wrapped in `<Suspense>`
- [ ] Lists paginated with `.range()`

## Examples

- "Dashboard is slow" → find sequential awaits and queries in loops; parallelize, embed, wrap secondary panels in Suspense.
- "Add search" → `.ilike('name', `%${q}%`)` for small tables; Postgres full-text search (`.textSearch`) with a GIN index for larger ones.

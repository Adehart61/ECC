# Next.js App Router Rules

## Components

- Server Components are the default. A file needs `'use client'` only if it uses state, effects, event handlers, or browser APIs.
- Keep client components small and at the leaves; pass server-fetched data down as props.
- Never import server-only modules (database clients with secrets, `next/headers`) into client components. Guard them with `import 'server-only'`.

## Data

- Fetch data in Server Components or server-only data functions, not in `useEffect`.
- Run independent fetches in parallel with `Promise.all`, not sequential `await`s.
- Reading `cookies()` or `headers()` makes a route dynamic. That is expected for authenticated pages.
- Caching defaults differ between Next.js major versions. Check `package.json` before assuming whether `fetch` or a route is cached, and be explicit (`export const dynamic`, `revalidate`, or `'use cache'` where supported).

## Mutations

- Use Server Actions for form submissions and mutations from your own UI.
- Use Route Handlers (`app/api/**/route.ts`) for webhooks, third-party callbacks, and public APIs.
- After a mutation, call `revalidatePath` or `revalidateTag` for affected data, then `redirect` if navigating.

## Routing

- Use `loading.tsx` and `<Suspense>` for streaming slow sections, `error.tsx` for error boundaries, `not-found.tsx` with `notFound()`.
- In recent Next.js versions `params` and `searchParams` are Promises — `await` them.
- Use route groups `(name)` to share layouts without affecting URLs.

---
name: playwright-supabase-e2e
description: End-to-end testing for Next.js + Supabase with Playwright — local Supabase stack, test users created via the admin API, reusable signed-in storage state, per-test data isolation, and an RLS test that proves users cannot see each other's data. Use when adding E2E tests or CI for an authenticated app.
---

# Playwright E2E for Next.js + Supabase

## When to Use

- Adding E2E tests to an app with Supabase Auth.
- Tests are flaky because they share data or sign in through the UI every time.
- You want a regression test for RLS.

## How It Works

Tests run against the local Supabase stack (`supabase start`). A setup project creates test users with the service-role admin API, signs in once, and saves browser storage state. Tests reuse that state and create their own data.

### Step 1: Install

```bash
npm init playwright@latest   # choose TypeScript, tests in e2e/
```

### Step 2: Config

```ts
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  use: { baseURL: 'http://localhost:3000', trace: 'on-first-retry' },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: 'e2e/.auth/user.json' },
      dependencies: ['setup'],
    },
  ],
  webServer: {
    command: 'npm run build && npm run start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
})
```

Add `e2e/.auth/` to `.gitignore`.

### Step 3: Test users

```ts
// e2e/helpers/supabase.ts
import { createClient } from '@supabase/supabase-js'

// Local stack only — values from `npx supabase status`
export const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
})

export async function createTestUser(email: string, password = 'Test-password-123!') {
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  if (error && !/already/i.test(error.message)) throw error
  return { email, password, id: data.user?.id }
}
```

Guard against running on production: refuse unless `SUPABASE_URL` contains `127.0.0.1` or `localhost`.

### Step 4: Auth setup

```ts
// e2e/auth.setup.ts
import { test as setup, expect } from '@playwright/test'
import { createTestUser } from './helpers/supabase'

setup('sign in', async ({ page }) => {
  const user = await createTestUser('e2e-user@example.test')
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill(user.password)
  await page.getByRole('button', { name: /sign in/i }).click()
  await expect(page).toHaveURL(/\/app/)
  await page.context().storageState({ path: 'e2e/.auth/user.json' })
})
```

### Step 5: A feature test with isolated data

```ts
// e2e/projects.spec.ts
import { test, expect } from '@playwright/test'

test('create a project', async ({ page }) => {
  const name = `Project ${crypto.randomUUID().slice(0, 8)}`
  await page.goto('/app/projects')
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create project' }).click()
  await expect(page.getByText(name)).toBeVisible()
})
```

Unique names per test let tests run in parallel without cleanup races.

### Step 6: RLS regression test

```ts
// e2e/rls.spec.ts
import { test, expect } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { createTestUser } from './helpers/supabase'

test('users cannot read each other\'s projects', async () => {
  const url = process.env.SUPABASE_URL!, anon = process.env.SUPABASE_ANON_KEY!
  const a = await createTestUser('rls-a@example.test')
  const b = await createTestUser('rls-b@example.test')

  const clientA = createClient(url, anon)
  await clientA.auth.signInWithPassword(a)
  const { data: created } = await clientA.from('projects').insert({ name: 'secret' }).select('id').single()

  const clientB = createClient(url, anon)
  await clientB.auth.signInWithPassword(b)
  const { data } = await clientB.from('projects').select('id').eq('id', created!.id)
  expect(data).toEqual([])
})
```

### CI outline (GitHub Actions)

1. `supabase/setup-cli` action, then `supabase start` (Docker is available on `ubuntu-latest`).
2. Export URL and keys from `supabase status -o env` into the job environment.
3. `npx playwright install --with-deps chromium`, then `npx playwright test`.
4. Upload `playwright-report/` as an artifact on failure.

## Checklist

- [ ] Tests only ever target a local or dedicated test project
- [ ] Sign-in happens once in setup, not in every test
- [ ] Test data uses unique names
- [ ] Locators use roles and labels, not CSS classes
- [ ] At least one RLS isolation test per sensitive table

## Examples

- "Add E2E tests for checkout" → stub Stripe with test-mode keys and `stripe trigger`, or test up to the redirect to `checkout.stripe.com`.
- "Tests flaky in CI" → check shared data, missing `await expect`, and `webServer` timeout.

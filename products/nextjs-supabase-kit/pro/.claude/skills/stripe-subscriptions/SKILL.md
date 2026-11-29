---
name: stripe-subscriptions
description: Add Stripe subscription billing to a Next.js + Supabase app — customers table, Checkout Sessions, Customer Portal, a verified and idempotent webhook that syncs subscription state into Postgres, and feature gating via RLS-safe reads. Use when adding paid plans or debugging billing state.
---

# Stripe Subscriptions with Next.js + Supabase

## When to Use

- Adding monthly/yearly paid plans.
- Subscription status in your DB disagrees with Stripe.
- Gating features by plan.

## How It Works

Stripe is the source of truth. Your app starts Checkout, Stripe calls your webhook, the webhook writes subscription state to Supabase using the service-role key, and the app reads that state under RLS.

```text
User → Server Action → Stripe Checkout → Stripe → POST /api/stripe/webhook → Supabase (service role)
                                                                   App reads public.subscriptions (RLS)
```

### Step 1: Schema

```sql
create table public.billing_customers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  stripe_customer_id text unique not null
);
alter table public.billing_customers enable row level security;
-- no policies: only the service role touches this table

create table public.subscriptions (
  id text primary key,                      -- Stripe subscription ID
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null,                     -- active, trialing, past_due, canceled, ...
  price_id text not null,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);
create index subscriptions_user_id_idx on public.subscriptions (user_id);
alter table public.subscriptions enable row level security;
create policy "subscriptions: owner can read" on public.subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);

create table public.stripe_events (
  id text primary key,
  processed_at timestamptz not null default now()
);
alter table public.stripe_events enable row level security;
```

Users can read their own subscription but never write it.

### Step 2: Server-only clients

```ts
// src/lib/stripe.ts
import 'server-only'
import Stripe from 'stripe'
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)
```

```ts
// src/lib/supabase/admin.ts
import 'server-only'
import { createClient } from '@supabase/supabase-js'
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
)
```

### Step 3: Start Checkout

```ts
'use server'
import { redirect } from 'next/navigation'
import { z } from 'zod'

const ALLOWED_PRICES = new Set([process.env.STRIPE_PRICE_PRO_MONTHLY, process.env.STRIPE_PRICE_PRO_YEARLY])

export async function startCheckout(priceId: string) {
  if (!ALLOWED_PRICES.has(z.string().parse(priceId))) throw new Error('Invalid plan')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/sign-in')

  const customerId = await getOrCreateCustomer(user.id, user.email!)
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/app/billing?success=1`,
    cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/pricing`,
    client_reference_id: user.id,
    subscription_data: { metadata: { user_id: user.id } },
  })
  redirect(session.url!)
}

async function getOrCreateCustomer(userId: string, email: string) {
  const { data } = await supabaseAdmin
    .from('billing_customers').select('stripe_customer_id').eq('user_id', userId).maybeSingle()
  if (data) return data.stripe_customer_id
  const customer = await stripe.customers.create({ email, metadata: { user_id: userId } })
  await supabaseAdmin.from('billing_customers').insert({ user_id: userId, stripe_customer_id: customer.id })
  return customer.id
}
```

Only accept price IDs from an allowlist — never charge a price the client chose freely.

### Step 4: Webhook

```ts
// src/app/api/stripe/webhook/route.ts
import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { supabaseAdmin } from '@/lib/supabase/admin'

export async function POST(req: Request) {
  const body = await req.text()                     // raw body — required for signature check
  const sig = req.headers.get('stripe-signature')
  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig!, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch {
    return new Response('Invalid signature', { status: 400 })
  }

  const { error: insertError } = await supabaseAdmin.from('stripe_events').insert({ id: event.id })
  if (insertError?.code === '23505') return new Response('Already processed', { status: 200 }) // idempotency
  if (insertError) return new Response('DB error', { status: 500 }) // Stripe will retry

  try {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await syncSubscription(event.data.object as Stripe.Subscription)
        break
    }
  } catch (err) {
    await supabaseAdmin.from('stripe_events').delete().eq('id', event.id) // allow Stripe retry
    console.error('[stripe webhook]', event.type, err)
    return new Response('Handler error', { status: 500 })
  }
  return new Response('ok')
}

async function syncSubscription(sub: Stripe.Subscription) {
  const userId = sub.metadata.user_id
  if (!userId) throw new Error(`subscription ${sub.id} has no user_id metadata`)
  const item = sub.items.data[0]
  const periodEnd = item?.current_period_end ?? (sub as unknown as { current_period_end?: number }).current_period_end
  await supabaseAdmin.from('subscriptions').upsert({
    id: sub.id,
    user_id: userId,
    status: sub.status,
    price_id: item.price.id,
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    cancel_at_period_end: sub.cancel_at_period_end,
    updated_at: new Date().toISOString(),
  })
}
```

`current_period_end` moved from the subscription to its items in newer Stripe API versions; the code above handles both.

Exclude the webhook path from auth redirects in middleware/proxy.

### Step 5: Customer Portal

```ts
'use server'
export async function openBillingPortal() {
  // ...getUser(), look up stripe_customer_id with supabaseAdmin
  const portal = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${process.env.NEXT_PUBLIC_SITE_URL}/app/billing`,
  })
  redirect(portal.url)
}
```

### Step 6: Gate features

```ts
export async function hasActivePlan() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('subscriptions').select('status')
    .in('status', ['active', 'trialing']).limit(1)
  return (data?.length ?? 0) > 0
}
```

For hard limits (e.g. projects per plan), enforce them in RLS `with check` or a Postgres function, not only in UI.

### Local testing

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook   # prints the whsec_ secret for .env.local
stripe trigger customer.subscription.created
```

## Checklist

- [ ] Webhook verifies signature using the raw body
- [ ] Events processed idempotently
- [ ] Price IDs allowlisted server-side
- [ ] Users cannot write `subscriptions` or `billing_customers`
- [ ] Webhook route excluded from auth middleware
- [ ] Production webhook endpoint and secret configured in the Stripe dashboard

## Examples

- "Add a Pro plan" → create Product/Price in Stripe, Steps 1–6, pricing page calling `startCheckout`.
- "User paid but app says free" → check `stripe_events` for the event, webhook logs, and that `subscription_data.metadata.user_id` was set at Checkout.

---
name: supabase-edge-functions
description: Write, test, and deploy Supabase Edge Functions (Deno) — auth-aware functions that respect RLS, secrets, CORS for browser calls, database webhooks, and scheduled jobs. Use for background work, third-party webhooks, or logic that should run next to the database instead of in Next.js.
---

# Supabase Edge Functions

## When to Use

- Work triggered by database changes (send email on insert).
- Scheduled jobs (nightly cleanup, digests).
- Logic shared by web and mobile clients.
- Not needed for ordinary app mutations — Next.js Server Actions already cover those.

## How It Works

Edge Functions are TypeScript running on Deno, deployed per function from `supabase/functions/<name>/index.ts`. Each request carries the caller's JWT in `Authorization`, so you can create a client that acts as that user and stays under RLS.

### Create and run

```bash
npx supabase functions new send-welcome
npx supabase functions serve            # local, hot reload
npx supabase functions deploy send-welcome
npx supabase secrets set RESEND_API_KEY=...   # production secrets
```

Local secrets go in `supabase/functions/.env` (gitignored).

### Function acting as the caller (RLS applies)

```ts
// supabase/functions/project-summary/index.ts
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } },
  )
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('Unauthorized', { status: 401, headers: cors })

  const { data, error } = await supabase.from('projects').select('id, name')
  if (error) return new Response('Error', { status: 500, headers: cors })
  return Response.json({ count: data.length, projects: data }, { headers: cors })
})
```

`SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are provided automatically in deployed functions. Set `ALLOWED_ORIGIN` to your site in production instead of `*`.

Call from Next.js: `await supabase.functions.invoke('project-summary')` — the client forwards the user's token.

### Privileged functions (service role)

For webhooks and cron jobs with no user, create the client with `SUPABASE_SERVICE_ROLE_KEY`. Then **you** are responsible for authorization:

- Third-party webhooks: verify the provider's signature.
- Internal triggers: deploy with JWT verification on (default) and call with the service-role key, or check a shared secret header.

### Database webhook (on insert)

In the dashboard: **Database → Webhooks** → table `profiles`, event `INSERT`, type "Supabase Edge Functions", function `send-welcome`. The payload contains `record` (the new row) and `type`.

### Scheduled job

Use `pg_cron` + `pg_net` to call a function on a schedule (or the dashboard's **Integrations → Cron**):

```sql
select cron.schedule('nightly-cleanup', '0 3 * * *', $$
  select net.http_post(
    url := 'https://<project-ref>.supabase.co/functions/v1/cleanup',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'))
  );
$$);
```

Store the key in Vault, never inline in SQL.

## Checklist

- [ ] User-facing functions use the caller's JWT, not the service role
- [ ] Privileged functions verify signatures or a secret
- [ ] CORS handled for browser callers, origin restricted in production
- [ ] Secrets set with `supabase secrets set`, not committed
- [ ] Errors logged with context; generic responses returned

## Examples

- "Email new users" → database webhook on `profiles` insert → `send-welcome` with service role + email API key secret.
- "Delete accounts inactive for a year" → scheduled `cleanup` function using `auth.admin.deleteUser`.

---
name: supabase-storage-uploads
description: Implement file uploads with Supabase Storage in Next.js — private buckets, per-user folder policies, client uploads with signed upload URLs, server-validated size and type, signed download URLs, and image display with next/image. Use when adding avatars, attachments, or any user files.
---

# Supabase Storage Uploads

## When to Use

- Avatars, document attachments, user-generated images.
- Uploads fail with "new row violates row-level security policy".
- Files are publicly reachable when they should not be.

## How It Works

Storage objects are rows in `storage.objects`, protected by RLS like any table. Decide per bucket: **private** (access via signed URLs, default) or **public** (anyone with the URL can read; still needs policies to write).

### Step 1: Bucket + policies (migration)

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('attachments', 'attachments', false, 10485760, array['image/png','image/jpeg','image/webp','application/pdf'])
on conflict (id) do nothing;

create policy "attachments: read own" on storage.objects
  for select to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "attachments: upload own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "attachments: delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
```

Bucket-level `file_size_limit` and `allowed_mime_types` are enforced by Supabase — do not rely only on client checks.

### Step 2a: Small files — upload from the browser

```tsx
'use client'
import { createClient } from '@/lib/supabase/client'

async function upload(file: File, userId: string) {
  const supabase = createClient()
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'bin'
  const path = `${userId}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from('attachments').upload(path, file, {
    contentType: file.type,
    upsert: false,
  })
  if (error) throw error
  return path // store this path in your table, not a URL
}
```

### Step 2b: Server-controlled — signed upload URL

Use when the server must decide the path or record metadata first.

```ts
'use server'
export async function getUploadUrl(fileName: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')
  const ext = z.string().regex(/^[a-z0-9]{1,8}$/).parse(fileName.split('.').pop()?.toLowerCase())
  const path = `${user.id}/${crypto.randomUUID()}.${ext}`
  const { data, error } = await supabase.storage.from('attachments').createSignedUploadUrl(path)
  if (error) throw error
  return { path, token: data.token }
}
```

Client then calls `supabase.storage.from('attachments').uploadToSignedUrl(path, token, file)`.

### Step 3: Store the path, not the URL

```sql
alter table public.projects add column cover_path text;
```

### Step 4: Display private files

```ts
const { data } = await supabase.storage.from('attachments').createSignedUrl(path, 60 * 60)
// data.signedUrl — valid for 1 hour
```

For many files use `createSignedUrls(paths, expiresIn)`. With `next/image`, add your Supabase host to `images.remotePatterns` in `next.config`.

### Step 5: Clean up

When deleting a row that references a file, also `remove([path])` from storage, or schedule cleanup — orphaned files cost money.

## Checklist

- [ ] Bucket private unless content is truly public
- [ ] Policies scoped by `bucket_id` AND folder
- [ ] Size/type limits set on the bucket
- [ ] Random file names (no user-controlled paths)
- [ ] DB stores paths; URLs generated on demand

## Examples

- "Add avatar upload" → public `avatars` bucket (read: everyone; write: own folder), `upsert: true` at `${userId}/avatar.webp`, append `?v=<updated_at>` to bust caches.
- "Attach PDFs to invoices" → private bucket, Step 2b, `invoice_files` table with path + owner.

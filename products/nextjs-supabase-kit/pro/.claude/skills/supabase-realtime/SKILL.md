---
name: supabase-realtime
description: Add live updates to Next.js with Supabase Realtime — Postgres changes subscriptions that respect RLS, broadcast for ephemeral events, presence for who's-online, and correct subscribe/cleanup in React client components. Use for chat, live dashboards, collaborative features, or notifications.
---

# Supabase Realtime in Next.js

## When to Use

- Chat, comments, notifications, live dashboards.
- "Who's online" indicators or typing indicators.
- Data changes in another tab or by another user should appear without refresh.

## How It Works

Three features over one websocket:

| Feature | Use for | Persists? |
|---|---|---|
| Postgres Changes | Rows inserted/updated/deleted | Yes (it's your table) |
| Broadcast | Ephemeral messages: typing, cursors | No |
| Presence | Who is connected to a channel | No |

Pattern: render initial data on the server, then subscribe in a small client component.

### Step 1: Enable Postgres Changes for a table (migration)

```sql
alter publication supabase_realtime add table public.messages;
```

RLS select policies decide which change events each user receives.

### Step 2: Server renders initial data

```tsx
// src/app/app/rooms/[id]/page.tsx
const { data: messages } = await supabase
  .from('messages').select('id, body, user_id, created_at')
  .eq('room_id', id).order('created_at').limit(100)
return <LiveMessages roomId={id} initial={messages ?? []} />
```

### Step 3: Subscribe in a client component

```tsx
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Tables } from '@/types/database.types'

type Message = Pick<Tables<'messages'>, 'id' | 'body' | 'user_id' | 'created_at'>

export function LiveMessages({ roomId, initial }: { roomId: string; initial: Message[] }) {
  const [messages, setMessages] = useState(initial)

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`room:${roomId}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` },
        (payload) => {
          const msg = payload.new as Message
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]))
        })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [roomId])

  return <ul>{messages.map((m) => <li key={m.id}>{m.body}</li>)}</ul>
}
```

- Always `removeChannel` in cleanup, or subscriptions leak on navigation.
- Dedupe by ID: the sender may also add the message optimistically.
- `filter` supports `eq`, `neq`, `lt`, `lte`, `gt`, `gte`, `in` on one column.
- `DELETE` payloads only include the primary key unless the table has `replica identity full`.

### Broadcast (typing indicator)

```ts
const channel = supabase.channel(`room:${roomId}`, { config: { broadcast: { self: false } } })
channel.on('broadcast', { event: 'typing' }, ({ payload }) => showTyping(payload.userId)).subscribe()
channel.send({ type: 'broadcast', event: 'typing', payload: { userId } })
```

For private rooms, use private channels with Realtime authorization policies on `realtime.messages` so only members can join.

### Presence

```ts
const channel = supabase.channel(`room:${roomId}`)
channel
  .on('presence', { event: 'sync' }, () => setOnline(Object.keys(channel.presenceState())))
  .subscribe(async (status) => {
    if (status === 'SUBSCRIBED') await channel.track({ userId, name })
  })
```

## Alternative: refresh on change

For low-frequency updates, a subscription that calls `router.refresh()` re-renders Server Components with fresh data and keeps all rendering on the server.

## Checklist

- [ ] Table added to `supabase_realtime` publication
- [ ] RLS select policy limits who receives events
- [ ] Channel removed on unmount
- [ ] Initial data rendered on the server
- [ ] Private channels for non-public broadcast/presence

## Examples

- "Live notifications bell" → subscribe to `notifications` inserts filtered by `user_id=eq.${user.id}`.
- "Show who's viewing this doc" → Presence on `doc:${id}`.

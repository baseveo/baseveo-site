---
title: "Open a private channel"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/realtime/README.md"
prev: false
next: false
tableOfContents: false
---

Policies on `realtime.messages` open private channels: `SELECT` to receive, `INSERT` to send. Here each todo has a room, named `todo:` and its ID, for those who can read this todo:

```bash
baseveo migration new todo_rooms
```

```sql title="baseveo/migrations/<date>_todo_rooms.sql"
CREATE POLICY receive_in_todo_rooms ON realtime.messages FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM todos WHERE topic = 'todo:' || todos.id));
CREATE POLICY send_in_todo_rooms ON realtime.messages FOR INSERT TO authenticated
    WITH CHECK (EXISTS (SELECT 1 FROM todos WHERE topic = 'todo:' || todos.id));
```

```bash
baseveo db push
```

The query on `todos` goes through the policies of `todos`. Share a todo as in [Row level security](/docs/guides/row-level-security/share-a-row/), and its room opens to the new member without another policy.

```ts title="src/todo-room.ts"
import { baseveo } from './baseveo';

interface Room {
  onPeople: (userIds: string[]) => void;
  onTyping: (userId: string) => void;
  /** Refused, or no longer allowed: the client does not join again. */
  onClosed: (reason: string) => void;
}

/** Joins the room of a todo. */
export function openRoom(todoId: string, userId: string, { onPeople, onTyping, onClosed }: Room) {
  const channel = baseveo.realtime.channel('todo:' + todoId, { private: true, presenceKey: userId });
  channel
    .on('presence', { event: 'sync' }, () => onPeople(Object.keys(channel.presenceState())))
    .on('broadcast', { event: 'typing' }, ({ payload }) => onTyping(String(payload.userId)))
    .subscribe((status) => {
      if (status.status === 'joined') void channel.track({});
      if (status.status === 'closed') onClosed(status.error.details.reason ?? status.error.code);
    });
  return {
    sayTyping: () => channel.send({ event: 'typing', payload: { userId } }),
    leave: () => channel.unsubscribe(),
  };
}
```

- The policies decide who enters, not what they say. A member can send any `userId` and any presence key: do not decide anything with them.
- A broadcast is not kept: whoever is not there never gets it. Write in a table what must last.
- Rights are read when joining, then at each renewal of the token. To close a room at once to someone who lost access, see [Private channels](/docs/reference/realtime/private-channels/).

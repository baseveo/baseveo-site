# Realtime

Show changes as they happen: rows that someone else writes, people who are there, and messages between browsers.

This guide follows the `todos` of the signed-in person, counts the visitors of a page, then opens a private room for each todo. It works on the local stack of the CLI as on a server. Tested with Vite 8.4 and `@baseveo/baseveo-js` 0.5.

## Follow the changes of a table

Prepare the application as in [Authentication](/docs/guides/authentication/prepare-the-application/), with its `todos` table. Nothing is sent until the table is in the publication `baseveo_realtime`:

```bash
baseveo migration new follow_todos
```

```sql title="baseveo/migrations/<date>_follow_todos.sql"
ALTER PUBLICATION baseveo_realtime ADD TABLE todos;
```

```bash
baseveo db push
```

```ts title="src/live-todos.ts"
import { baseveo } from './baseveo';
import { todosRow, type TodosRow } from './database';

/** Calls show with the todos of the person, now and after each change. Returns a function that stops. */
export function followTodos(show: (todos: TodosRow[]) => void, fail: (error: Error) => void) {
  let lastLoad = 0;
  async function load() {
    const thisLoad = ++lastLoad;
    const { data, error } = await baseveo.from('todos', todosRow).select().order('id');
    if (thisLoad !== lastLoad) return; // a newer list is on its way, or nobody listens
    if (error) return fail(error);
    show(data);
  }
  const subscription = baseveo.realtime.subscribe({ table: 'todos' }, {
    onChange: () => void load(),
    onStatus: (status) => {
      if (status.status === 'error') fail(status.error);
      else void load(); // 'subscribed', or 'missed' after a lost connection
    },
  });
  return () => {
    lastLoad++;
    subscription.unsubscribe();
  };
}
```

The list is read once the subscription is ready, so no change falls between the two. After a lost connection, the client subscribes again by itself and says `missed`: read the list again, since nothing repeats what happened meanwhile.

Reading the whole list at each change is right for a short one. For a long or busy one, use [the row that comes with the change](/docs/reference/js-sdk/realtime/) and a [filter](/docs/reference/realtime/filters/).

### Who receives what

The policies of the table decide: Alice receives the new and changed rows that she can read, and nothing about the others. A deletion is different. The row is gone, so no policy can check it: everyone who may read the table and follows it learns the **primary key** of the deleted row, and nothing else. Do not put a secret in a primary key.

## Show who is there

A channel links browsers without going through a table. Presence says who is in it.

```ts title="src/visitors.ts"
import { baseveo } from './baseveo';

/** Calls show with the number of visitors, at each arrival and departure. Returns a function that leaves. */
export function countVisitors(page: string, show: (visitors: number) => void) {
  const channel = baseveo.realtime.channel('visitors:' + page);
  channel
    .on('presence', { event: 'sync' }, () => show(Object.keys(channel.presenceState()).length))
    .subscribe((status) => {
      if (status.status === 'joined') void channel.track({});
    });
  return () => channel.unsubscribe();
}
```

This channel is public: **anyone with the `anon` key can join it, read it and write in it**, under any name. It suits a counter, not a conversation. If your application needs none, close them all with [`PUBLIC_CHANNELS=false`](/docs/reference/realtime/public-channels/).

## Open a private channel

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

## Go live

- Push the migrations with `baseveo db push --remote`.
- A reverse proxy in front of the server must let WebSockets through, on `/realtime/v1/websocket`.
- In an application that keeps its session in a cookie, [the server gives the page a token](/docs/reference/realtime/server-rendered-pages/) for realtime.

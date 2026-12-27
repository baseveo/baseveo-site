---
title: "Follow the changes of a table"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/realtime/README.md"
prev: false
next: false
tableOfContents: false
---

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

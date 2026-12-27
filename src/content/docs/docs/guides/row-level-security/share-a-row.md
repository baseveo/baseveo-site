---
title: "Share a row"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/row-level-security/README.md"
prev: false
next: false
tableOfContents: false
---

A second table says who else can read a todo.

```bash
baseveo migration new share_todos
```

```sql title="baseveo/migrations/<date>_share_todos.sql"
ALTER TABLE todos ADD CONSTRAINT todos_id_owner_key UNIQUE (id, owner);

CREATE TABLE todo_members (
    todo_id bigint NOT NULL,
    owner uuid NOT NULL DEFAULT baseveo.user_id(),
    member uuid NOT NULL,
    PRIMARY KEY (todo_id, member),
    -- The todo must belong to the owner: nobody shares the todo of someone else.
    FOREIGN KEY (todo_id, owner) REFERENCES todos (id, owner) ON DELETE CASCADE
);
CREATE INDEX todo_members_member_idx ON todo_members (member);
ALTER TABLE todo_members ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON todo_members TO authenticated;

-- The owner shares and stops sharing.
CREATE POLICY own_shares ON todo_members TO authenticated
    USING (owner = baseveo.user_id()) WITH CHECK (owner = baseveo.user_id());
-- A member sees what is shared with them.
CREATE POLICY shared_with_me ON todo_members FOR SELECT TO authenticated
    USING (member = baseveo.user_id());

-- Members read the todo. Only its owner still changes it.
CREATE POLICY shared_todos ON todos FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM todo_members WHERE todo_id = todos.id AND member = baseveo.user_id()));
```

```bash
baseveo db push
baseveo gen types -o src/database.ts
```

A person gets a row as soon as one policy accepts it: `shared_todos` adds rows to `own_todos` and takes none away.

The policies of `todo_members` never read `todos`. If they did, each table would wait for the other's policies, and Postgres would stop with `infinite recursion detected in policy`. That is why `todo_members` keeps its own `owner`, which the foreign key checks.

```ts title="src/sharing.ts"
import { baseveo } from './baseveo';
import { todosRow } from './database';

export async function share(todoId: string, member: string) {
  const { error } = await baseveo.from('todo_members').insert({ todo_id: todoId, member });
  if (error) throw error;
}

export async function stopSharing(todoId: string, member: string) {
  const { error } = await baseveo.from('todo_members').delete().eq('todo_id', todoId).eq('member', member);
  if (error) throw error;
}

/** The person's own todos and those shared with them: the policies choose. */
export async function readTodos() {
  const { data, error } = await baseveo.from('todos', todosRow).select().order('id');
  if (error) throw error;
  return data;
}
```

`member` is a user's ID, which `(await baseveo.auth.getUser()).data.id` gives to that user. The API finds nobody by their address: do that on a server, with [`listUsers`](/docs/reference/js-sdk/administration/).

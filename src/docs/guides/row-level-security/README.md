# Row level security

The browser talks to your database's API directly, with a key that anyone can read in your application. Postgres itself decides which rows each person gets, with policies that you write in SQL.

This guide gives each person their own todos, shares some of them, and lets an administrator read them all. It works on the local stack of the CLI as on a server. Tested with Vite 8.4 and `@baseveo/baseveo-js` 0.5.

## How a request is checked

Each request runs with one of three roles:

| Role | Who | Policies |
| --- | --- | --- |
| `anon` | a request with the `anon` key and nobody signed in | apply |
| `authenticated` | a signed-in user, [anonymous users](/docs/reference/auth/anonymous-sign-in/) included | apply |
| `service_role` | your own servers, with the secret key | do not apply |

Two things must then agree. A `GRANT` opens the table to the role, and a policy chooses the rows. A new table is closed to `anon` and `authenticated`.

**Enable row level security on every table that you grant to them.** With the grant and without row level security, anyone with the `anon` key gets every row that the grant opens.

A policy knows the person from their access token:

| Function | Gives |
| --- | --- |
| `baseveo.user_id()` | the user's ID, `NULL` when nobody is signed in |
| `baseveo.app_metadata()` | what your servers wrote about the user: use it to decide |
| `baseveo.user_metadata()` | what the user wrote about themselves: never use it to decide |
| `baseveo.aal()` | `aal2` after a second factor, `aal1` otherwise |

The [reference](/docs/reference/rest/making-a-table-accessible/) lists the others.

## Keep rows to their owner

Prepare the application as in [Authentication](/docs/guides/authentication/prepare-the-application/), with its `todos` table. Its policy already gives each person their own rows:

```sql
CREATE POLICY own_todos ON todos
    USING (owner = baseveo.user_id()) WITH CHECK (owner = baseveo.user_id());
```

- `USING` chooses the rows that the person can read, change and delete. The others do not exist for them: no error, no row.
- `WITH CHECK` refuses the rows that they may not write, with `permission_denied`. Without it, Postgres applies `USING` to them too.
- `owner` fills itself, with `DEFAULT baseveo.user_id()`: the application does not send it.

Your queries need no filter on the owner. Policies run for each request, so index the columns that they compare:

```bash
baseveo migration new index_todos
```

```sql title="baseveo/migrations/<date>_index_todos.sql"
CREATE INDEX todos_owner_idx ON todos (owner);
```

## Share a row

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

## Give an administrator access

Only your servers write `app_metadata`, so a policy can trust it.

```bash
baseveo migration new admins_read_todos
```

```sql title="baseveo/migrations/<date>_admins_read_todos.sql"
CREATE POLICY admins_read_todos ON todos FOR SELECT TO authenticated
    USING (baseveo.app_metadata()->>'role' = 'admin');
```

```bash
baseveo db push
```

A script with the `service_role` key names the administrator:

```js title="scripts/make-admin.mjs"
import { createClient } from '@baseveo/baseveo-js';

const { auth } = createClient({
  url: process.env.BASEVEO_URL,
  apiKey: process.env.BASEVEO_SERVICE_ROLE_KEY,
});
const { data, error } = await auth.admin.updateUserById(process.argv[2], { appMetadata: { role: 'admin' } });
if (error) throw error;
console.log(data.email, 'is an administrator');
```

```bash title=".env.server.local"
BASEVEO_URL=http://localhost:54400
BASEVEO_SERVICE_ROLE_KEY=<service_role key>
```

```bash
node --env-file=.env.server.local scripts/make-admin.mjs <user ID>
```

Git ignores this file, and Vite publishes no variable without the `VITE_` prefix: keep it that way.

The token holds a copy of `app_metadata`, so the change counts from the next one: at most 15 minutes, or at once if the application calls `baseveo.auth.refreshSession()`. The same delay applies when you take the role away. [Its size is limited](/docs/reference/auth/metadata-in-policies/): keep a role or a plan there, and lists in a table.

## Require a second factor

After a password alone, a session works at the level `aal1`, even for someone who has a second factor. A `RESTRICTIVE` policy adds a condition to all the others. Here, an administrator reads everything only with `aal2`, and everyone keeps their own rows:

```bash
baseveo migration new admins_need_second_factor
```

```sql title="baseveo/migrations/<date>_admins_need_second_factor.sql"
CREATE POLICY admins_need_second_factor ON todos AS RESTRICTIVE FOR SELECT TO authenticated
    USING (baseveo.aal() = 'aal2'
        OR baseveo.app_metadata()->>'role' IS DISTINCT FROM 'admin'
        OR owner = baseveo.user_id());
```

```bash
baseveo db push
```

For a table that always needs a second factor, `USING (baseveo.aal() = 'aal2')` is enough. [Authentication](/docs/guides/authentication/add-a-second-factor/) shows how to enrol one and enter its code.

## Try a policy in the SQL editor

Studio's SQL editor acts as the owner of your tables, who sees every row. To see what someone gets, take their role and their identity for one transaction, which `ROLLBACK` undoes:

```sql
BEGIN;
SELECT set_config('request.user_id', '<user ID>', true),
       set_config('request.app_metadata', '{"role": "admin"}', true),
       set_config('request.claims', '{"aal": "aal2"}', true);
SET LOCAL ROLE authenticated;
SELECT * FROM todos;
ROLLBACK;
```

`SELECT DISTINCT owner FROM todos` gives IDs to try. These `request.*` settings are internal and may change in a later version: use them to try a policy, never in a policy or in your application.

Then check the refusals from the application, with two accounts: one must not read, change or delete the rows of the other.

## Avoid the usual traps

- **A view skips the policies**, because it reads its tables as its owner. Create it `WITH (security_invoker = true)`.
- **So does a `SECURITY DEFINER` function.** See [Functions](/docs/reference/rest/functions/) before you write one.
- **An update that changes nothing is not an error.** When a policy hides the row, the answer is an empty list. Ask for one row with `.select().single()` to get an error.
- **`service_role` passes every policy.** It never goes in a browser, nor in a variable that starts with `VITE_`.

[Files](/docs/guides/files/) and [private channels](/docs/guides/realtime/open-a-private-channel/) use the same policies.

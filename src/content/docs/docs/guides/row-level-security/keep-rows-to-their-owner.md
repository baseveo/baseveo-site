---
title: "Keep rows to their owner"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/row-level-security/README.md"
prev: false
next: false
tableOfContents: false
---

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

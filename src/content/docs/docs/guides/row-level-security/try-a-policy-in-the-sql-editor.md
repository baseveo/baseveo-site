---
title: "Try a policy in the SQL editor"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/row-level-security/README.md"
prev: false
next: false
tableOfContents: false
---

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

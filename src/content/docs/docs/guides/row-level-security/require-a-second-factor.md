---
title: "Require a second factor"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/row-level-security/README.md"
prev: false
next: false
tableOfContents: false
---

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

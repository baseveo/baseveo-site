---
title: "Give an administrator access"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/row-level-security/README.md"
prev: false
next: false
tableOfContents: false
---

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

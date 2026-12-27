---
title: "Create the buckets"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/files/README.md"
prev: false
next: false
tableOfContents: false
---

Prepare the application as in [Authentication](/docs/guides/authentication/prepare-the-application/).

| Bucket | Who reads a file |
| --- | --- |
| private | those whom a policy allows, or anyone with a signed URL until it expires |
| public | anyone who has its address |

Only the `service_role` key creates a bucket. Studio does it in Storage; a script does it the same way on your machine and on your server:

```js title="scripts/create-buckets.mjs"
import { createClient } from '@baseveo/baseveo-js';

const { storage } = createClient({
  url: process.env.BASEVEO_URL,
  apiKey: process.env.BASEVEO_SERVICE_ROLE_KEY,
});
const buckets = {
  attachments: { public: false, fileSizeLimit: 5_000_000, allowedMimeTypes: ['image/*', 'application/pdf'] },
  avatars: { public: true, fileSizeLimit: 1_000_000, allowedMimeTypes: ['image/png', 'image/jpeg', 'image/webp'] },
};
for (const [name, options] of Object.entries(buckets)) {
  const existing = await storage.getBucket(name);
  const { error } = existing.data
    ? await storage.updateBucket(name, options)
    : await storage.createBucket(name, options);
  if (error) throw error;
}
```

```bash title=".env.server.local"
BASEVEO_URL=http://localhost:54400
BASEVEO_SERVICE_ROLE_KEY=<service_role key>
```

```bash
node --env-file=.env.server.local scripts/create-buckets.mjs
```

Git ignores this file, and Vite publishes no variable without the `VITE_` prefix: keep it that way.

The server checks the limits of the bucket at each upload, whatever the browser says. It also has [a limit of its own](/docs/reference/storage/configuration/), which a bucket cannot exceed. The type is the one that the browser declares: the server does not look inside the file.

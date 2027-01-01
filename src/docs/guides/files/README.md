# Files

Files live in buckets. Policies on the table `storage.objects` decide who reads and writes each one, as for the rows of your tables.

This guide keeps each person's attachments private, and publishes their picture. It works on the local stack of the CLI as on a server. Tested with Vite 8.4 and `@baseveo/baseveo-js` 0.7.

## Create the buckets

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

## Write the policies

Until a policy accepts them, nobody signed in can write a file, nor read one except by its public address.

```bash
baseveo migration new file_policies
```

```sql title="baseveo/migrations/<date>_file_policies.sql"
-- Attachments: each person has a folder named by their ID, for them alone.
CREATE POLICY own_attachments ON storage.objects TO authenticated
    USING (bucket_id = 'attachments' AND owner = baseveo.user_id())
    WITH CHECK (bucket_id = 'attachments' AND owner = baseveo.user_id()
        AND (storage.foldername(name))[1] = baseveo.user_id()::text);

-- Avatars: everyone reads them by their public address, each person writes their own.
CREATE POLICY own_avatar ON storage.objects TO authenticated
    USING (bucket_id = 'avatars' AND owner = baseveo.user_id())
    WITH CHECK (bucket_id = 'avatars' AND owner = baseveo.user_id()
        AND name = baseveo.user_id()::text);
```

```bash
baseveo db push
```

The service sets `owner` to whoever uploads: the application cannot choose it. The condition on the name keeps someone from taking a name in the folder of someone else. [More examples](/docs/reference/storage/granting-access-to-files/) are in the reference.

## Upload from the browser

```ts title="src/attachments.ts"
import { baseveo } from './baseveo';

const attachments = baseveo.storage.from('attachments');

async function myId() {
  const { data, error } = await baseveo.auth.getSession();
  if (error) throw error;
  if (!data) throw new Error('Sign in first.');
  return data.user.id;
}

/** Uploads a file chosen in an <input type="file"> and returns its path. */
export async function attach(file: File) {
  // A random name: two files called scan.pdf stay apart. The real one goes in the metadata.
  const path = `${await myId()}/${crypto.randomUUID()}`;
  const { error } = await attachments.upload(path, file, { metadata: { name: file.name } });
  if (error?.code === 'file_too_large') throw new Error('This file is too large.');
  if (error?.details.reason === 'content_type_not_allowed') throw new Error('Choose an image or a PDF.');
  if (error) throw error;
  return path;
}

export async function listAttachments() {
  const { data, error } = await attachments.list({ prefix: `${await myId()}/` });
  if (error) throw error;
  return data.map((file) => ({ path: file.name, name: String(file.user_metadata.name), size: file.size }));
}

export async function removeAttachment(path: string) {
  const { error } = await attachments.remove(path);
  if (error) throw error;
}
```

`list` answers one page: [search, sort and read the next ones](/docs/reference/js-sdk/searching-and-sorting-files/) with `listPage`.

## Show a private file

An `<img>` or a link sends no session. Give it a signed URL, which opens this file until it expires, for whoever has it:

```ts title="src/links.ts"
import { baseveo } from './baseveo';

/** An address for an <img>, valid for 10 minutes. */
export async function viewUrl(path: string) {
  const { data, error } = await baseveo.storage.from('attachments').createSignedUrl(path, 600);
  if (error) throw error;
  return data.signedUrl;
}

/** An address that saves the file under its real name. */
export async function saveUrl(path: string, name: string) {
  const { data, error } = await baseveo.storage.from('attachments').createSignedUrl(path, 600, { download: name });
  if (error) throw error;
  return data.signedUrl;
}
```

Only someone who can read the file can sign its address. Deleting or replacing the file ends its signed URLs. Nothing else does before they expire, so keep them short: see [Signed URLs](/docs/reference/storage/signed-urls/).

## Publish a picture

The address of a file in a public bucket never changes and needs no key. Each person has one file, named by their ID, which the next one replaces:

```ts title="src/avatar.ts"
import { baseveo } from './baseveo';

const avatars = baseveo.storage.from('avatars');

/** Replaces the picture of the signed-in person and returns its address. */
export async function changeAvatar(file: File) {
  const { data: session, error: sessionError } = await baseveo.auth.getSession();
  if (sessionError) throw sessionError;
  if (!session) throw new Error('Sign in first.');
  const { error } = await avatars.upload(session.user.id, file, { upsert: true, cacheControl: 'no-cache' });
  if (error) throw error;
  return avatarUrl(session.user.id);
}

export function avatarUrl(userId: string) {
  const { data, error } = avatars.getPublicUrl(userId);
  if (error) throw error;
  return data;
}
```

`no-cache` makes browsers ask whether the picture changed. Without it, they keep the old one [for a while](/docs/reference/storage/download/).

Never put a file in a public bucket because its address is hard to guess: addresses are shared, logged and indexed.

## Go live

- Run `scripts/create-buckets.mjs` with the address and the `service_role` key of your server, and push the migration with `baseveo db push --remote`.
- A reverse proxy in front of the server has its own size limit: raise it with that of your buckets.
- [Back up the files with the database](/docs/self-hosting/backup/): one without the other is not enough.

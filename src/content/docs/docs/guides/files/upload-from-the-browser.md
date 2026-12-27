---
title: "Upload from the browser"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/files/README.md"
prev: false
next: false
tableOfContents: false
---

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

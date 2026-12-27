---
title: "Show a private file"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/files/README.md"
prev: false
next: false
tableOfContents: false
---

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

---
title: "Publish a picture"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/files/README.md"
prev: false
next: false
tableOfContents: false
---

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

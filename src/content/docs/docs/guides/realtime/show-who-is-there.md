---
title: "Show who is there"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/realtime/README.md"
prev: false
next: false
tableOfContents: false
---

A channel links browsers without going through a table. Presence says who is in it.

```ts title="src/visitors.ts"
import { baseveo } from './baseveo';

/** Calls show with the number of visitors, at each arrival and departure. Returns a function that leaves. */
export function countVisitors(page: string, show: (visitors: number) => void) {
  const channel = baseveo.realtime.channel('visitors:' + page);
  channel
    .on('presence', { event: 'sync' }, () => show(Object.keys(channel.presenceState()).length))
    .subscribe((status) => {
      if (status.status === 'joined') void channel.track({});
    });
  return () => channel.unsubscribe();
}
```

This channel is public: **anyone with the `anon` key can join it, read it and write in it**, under any name. It suits a counter, not a conversation. If your application needs none, close them all with [`PUBLIC_CHANNELS=false`](/docs/reference/realtime/public-channels/).

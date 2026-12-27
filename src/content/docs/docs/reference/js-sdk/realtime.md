---
title: "Subscribe to rows"
editUrl: "https://github.com/Baseveo/baseveo-js/edit/main/README.md"
prev: false
next: false
description: "Listen for database changes and handle interruptions."
tableOfContents: false
toolPage: {"examples":[{"language":"ts","code":"const subscription = baseveo.realtime.subscribe(\n  {\n    table: 'notes',\n    event: 'INSERT', // '*' by default\n    filter: { column: 'owner', operator: 'eq', value: 42 }, // optional\n  },\n  {\n    onChange: (change) => console.log(change.event, change.record, change.old_record),\n    onStatus: (status) => {\n      if (status.status === 'missed') reload(); // changes lost during a disconnection\n      if (status.status === 'error') console.error(status.error.code);\n    },\n  },\n);\nsubscription.unsubscribe();"},{"language":"ts","code":"baseveo.realtime.subscribe(\n  {\n    table: 'orders',\n    filter: [\n      { column: 'amount', operator: 'gte', value: 100 },\n      { column: 'status', operator: 'in', value: ['new', 'paid, not sent'] }, // 1 to 100 values\n    ],\n  },\n  { onChange, onStatus },\n);"}]}
---

A single WebSocket connection, opened on the first subscription and closed after the last one. It sends the signed-in user's token and follows sign-in, refresh and sign-out; if the token cannot be refreshed, subscriptions fail instead of continuing anonymously. After a disconnection, the client reconnects, resubscribes and reports `missed`. A zod schema as the third argument checks and types `record`.

The table must be in the `baseveo_realtime` publication (see `baseveo-realtime/README.md`).

`filter` takes one filter, or up to 10 that must all hold:

The operators are `eq`, `neq`, `lt`, `lte`, `gt`, `gte` and `in`; other than a single `eq`, they need Baseveo v0.15.0 or later. A string, `'amount=gte.100'`, goes to the server as it is. Postgres compares, as the column's type, and a `NULL` column matches no filter, not even `neq`. When an update makes a row stop matching, nothing is sent.

**Deletes** are filtered on the old value, which row level security does not protect. Under RLS, a deleted row is therefore only sent when every filter is on the primary key: a `DELETE` subscription with another filter is refused, and a `*` subscription receives the other events alone.

The server checks the filters. A refused one reaches `onStatus` as `error`, with the code `invalid_filter` and a `details.reason` such as `unknown_column`, `invalid_filter_value` or `delete_filter_outside_key`; the subscription is then over.

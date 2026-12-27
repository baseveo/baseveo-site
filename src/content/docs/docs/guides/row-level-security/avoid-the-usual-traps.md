---
title: "Avoid the usual traps"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/row-level-security/README.md"
prev: false
next: false
tableOfContents: false
---

- **A view skips the policies**, because it reads its tables as its owner. Create it `WITH (security_invoker = true)`.
- **So does a `SECURITY DEFINER` function.** See [Functions](/docs/reference/rest/functions/) before you write one.
- **An update that changes nothing is not an error.** When a policy hides the row, the answer is an empty list. Ask for one row with `.select().single()` to get an error.
- **`service_role` passes every policy.** It never goes in a browser, nor in a variable that starts with `VITE_`.

[Files](/docs/guides/files/) and [private channels](/docs/guides/realtime/open-a-private-channel/) use the same policies.

---
title: "Keep the session"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/authentication/README.md"
prev: false
next: false
tableOfContents: false
---

Read the session once, when the application loads. The link of an email and the return from Google come back to this page with something in its address: open the session with it, then remove it from the address.

```ts title="src/session.ts"
import type { EmailLinkType } from '@baseveo/baseveo-js';
import { baseveo } from './baseveo';

const address = new URLSearchParams(location.search);
const token = address.get('token');
const code = address.get('code');
const type = address.get('type') as EmailLinkType;

/** Why the sign-in at Google did not work, such as access_denied. */
export const refusal = address.get('error');
/** The person followed a password reset link: ask for the new password. */
export const mustChoosePassword = token !== null && type === 'recovery';

function openSession() {
  if (token || code || refusal) history.replaceState(null, '', location.pathname);
  if (token) return baseveo.auth.verifyOtp({ type, token });
  if (code) return baseveo.auth.exchangeCodeForSession(code);
  return baseveo.auth.getSession();
}

/** Wait for it before showing the page: `data` is the session, or null. */
export const opening = openSession();
```

A link and a code work once, so they are used here, when the file loads, and not in a component that may start twice.

Then follow the changes. `TOKEN_REFRESHED` only renews the token: the person is the same.

```ts title="src/current-user.ts"
import { baseveo } from './baseveo';
import { opening } from './session';

/** Calls show with the address of the person, or null, now and at each change. */
export async function followUser(show: (email: string | null) => void) {
  baseveo.auth.onAuthStateChange((event, session) => {
    if (event !== 'TOKEN_REFRESHED') show(session?.user.email ?? null);
  });
  const { data, error } = await opening;
  show(data?.user.email ?? null);
  if (error) throw error; // a link already used, for example
}
```

Any script of the page can read `localStorage`. Load only scripts that you trust, or keep the session in a protected cookie with [server rendering](/docs/guides/server-rendering/).

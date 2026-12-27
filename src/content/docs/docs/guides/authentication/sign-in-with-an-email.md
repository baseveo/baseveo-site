---
title: "Sign in with an email"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/authentication/README.md"
prev: false
next: false
tableOfContents: false
---

Try this part on your server, with SMTP and `SITE_URL`, the page that the links open. Each email holds a link and a six-digit code: one use of either ends both.

```ts title="src/email.ts"
import { baseveo } from './baseveo';

/** Sends a sign-in email. It also creates the account of a new address. */
export async function sendSignInEmail(email: string) {
  const { error } = await baseveo.auth.signInWithOtp({ email });
  if (error) throw error;
}

/** Signs in with the code, for someone who reads their email on another device. */
export async function enterCode(email: string, code: string) {
  const { error } = await baseveo.auth.verifyOtp({ type: 'magiclink', email, code });
  if (error) throw error;
}

export async function sendPasswordReset(email: string) {
  const { error } = await baseveo.auth.resetPasswordForEmail(email);
  if (error) throw error;
}

/** After a reset link, which `mustChoosePassword` of src/session.ts tells. */
export async function choosePassword(password: string) {
  const { error } = await baseveo.auth.updateUser({ password });
  if (error) throw error;
}
```

- `src/session.ts` opens the links of all these emails.
- Both sending functions succeed even when the address has no account. Show the same message in every case.
- To change a password without a reset link, [send the current one too](/docs/reference/js-sdk/authentication/).
- The number of emails and the life of a link are limited: see [Emails](/docs/reference/auth/emails/). Their text can be changed there too.

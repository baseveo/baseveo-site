# Authentication

Sign people in with a password, a link sent by email or their Google account, keep their session in the browser, then ask for a second factor.

The examples are modules of one TypeScript application, without a framework: call their functions from your own forms and buttons. Tested with Vite 8.4 and `@baseveo/baseveo-js` 0.7.

What each part needs:

| Part | On your machine | On your server |
| --- | --- | --- |
| Password, session, second factor | yes | yes; the second factor needs [`MFA_ENCRYPTION_KEY`](/docs/reference/auth/second-factor/) |
| Address confirmation, links and codes, password reset | no: the local stack of the CLI sends no email | with [an SMTP server](/docs/self-hosting/production/email/) and `SITE_URL` |
| Google | no: the CLI does not pass its settings on | with [its settings](#sign-in-with-google) |

## Prepare the application

You need Node.js 22.12 or later, Docker, and the [Baseveo CLI](/docs/guides/getting-started/install-the-cli/).

```bash
npm create vite@latest my-app -- --template vanilla-ts --no-interactive
cd my-app
npm install @baseveo/baseveo-js zod
baseveo init --project-id my-app
baseveo start
```

Create the `todos` table and its policy as in [Create a table](/docs/guides/getting-started/create-a-table/), then write its types:

```bash
baseveo gen types -o src/database.ts
```

`baseveo status` prints the values for `.env.local`, which git ignores:

```bash title=".env.local"
VITE_BASEVEO_URL=http://localhost:54400
VITE_BASEVEO_ANON_KEY=<anon key>
```

One client serves the whole application. It keeps the session in `localStorage`, renews it and sends it with each request:

```ts title="src/baseveo.ts"
import { createClient } from '@baseveo/baseveo-js';

export const baseveo = createClient({
  url: import.meta.env.VITE_BASEVEO_URL,
  apiKey: import.meta.env.VITE_BASEVEO_ANON_KEY,
  storage: localStorage,
});
```

## Sign up with a password

```ts title="src/password.ts"
import { baseveo } from './baseveo';

/** Creates the account. Tells whether the person is signed in or must first open an email. */
export async function signUp(email: string, password: string): Promise<'signed in' | 'check your email'> {
  const { data, error } = await baseveo.auth.signUp({ email, password });
  if (error) throw error;
  return data ? 'signed in' : 'check your email';
}

export async function signIn(email: string, password: string) {
  const { error } = await baseveo.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut() {
  const { error } = await baseveo.auth.signOut();
  if (error) throw error;
}
```

A server that sends emails asks new users to confirm their address. `signUp` then opens no session, and answers the same when the address already has an account, so that nobody learns who has one. **Write nothing for the user before the session exists**: the table `todos` refuses a row from someone who is not signed in.

```ts title="src/first-todo.ts"
import { baseveo } from './baseveo';
import { todosRow } from './database';
import { signUp } from './password';

export async function signUpAndAddTodo(email: string, password: string, title: string) {
  if ((await signUp(email, password)) === 'check your email') return null; // later, once signed in
  const { data, error } = await baseveo.from('todos', todosRow).insert({ title }).select().single();
  if (error) throw error;
  return data;
}
```

`error.code` says what went wrong, such as `weak_password` or `invalid_grant`: see the [errors of the service](/docs/reference/auth/errors/).

## Keep the session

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

## Sign in with an email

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

## Sign in with Google

1. In the Google Cloud console, create an OAuth client of type "Web application". Its authorized redirect URI is your server's, not your application's: `https://api.example.com/auth/v1/callback`.
2. On the server, set the client and both addresses in [`compose/.env`](/docs/self-hosting/docker-compose/google-sign-in/), then recreate auth:

```bash
PUBLIC_URL=https://api.example.com
SITE_URL=https://app.example.com
OAUTH_GOOGLE_CLIENT_ID=<client ID>
OAUTH_GOOGLE_CLIENT_SECRET=<client secret>
```

The secret stays on the server. In the application, one call leaves for Google:

```ts title="src/google.ts"
import { baseveo } from './baseveo';

/** Whether the server has the settings above: hide the button otherwise. */
export async function hasGoogle() {
  const { data, error } = await baseveo.auth.getSettings();
  if (error) throw error;
  return data.providers.includes('google');
}

/** Leaves the page. Google sends the person back to redirectTo, where src/session.ts ends the sign-in. */
export async function signInWithGoogle() {
  const { error } = await baseveo.auth.signInWithOAuth({ provider: 'google', redirectTo: location.origin });
  if (error) throw error;
}
```

`redirectTo` must have the origin of `SITE_URL` or of one of `ADDITIONAL_REDIRECT_URLS`. The person must come back in the same browser: it holds a secret that the code needs.

[GitHub, Apple, Microsoft and OpenID Connect providers](/docs/reference/auth/oauth/) work the same way, with their own settings.

## Add a second factor

The person types their password again, scans a QR code with an authenticator application, then types its first code. The password proves that the change comes from them, not from someone who found the page open.

```ts title="src/second-factor.ts"
import { baseveo } from './baseveo';

/** Starts the enrolment. Show `qrCode` in an <img>, and `secret` for those who cannot scan it. */
export async function startEnrolment(currentPassword: string) {
  const { data, error } = await baseveo.auth.mfa.enroll({ friendlyName: 'Phone', issuer: 'My app', currentPassword });
  if (error) throw error;
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

/** Ends the enrolment with the first code. The recovery codes are shown only once. */
export async function finishEnrolment(factorId: string, code: string) {
  const verified = await baseveo.auth.mfa.challengeAndVerify({ factorId, code });
  if (verified.error) throw verified.error;
  // Within 5 minutes of that code, this needs no password.
  const { data, error } = await baseveo.auth.mfa.generateRecoveryCodes();
  if (error) throw error;
  return data.codes;
}

/** After each sign-in: whether to ask for a code before showing the application. */
export async function needsCode() {
  const { data, error } = await baseveo.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) throw error;
  return data.currentLevel === 'aal1' && data.nextLevel === 'aal2';
}

export async function enterSecondFactor(code: string) {
  const { data: factors, error } = await baseveo.auth.mfa.listFactors();
  if (error) throw error;
  const factor = factors.totp.find((candidate) => candidate.status === 'verified');
  if (!factor) throw new Error('No second factor');
  const verified = await baseveo.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (verified.error) throw verified.error;
}

/** For someone who lost their phone. */
export async function enterRecoveryCode(code: string) {
  const { error } = await baseveo.auth.mfa.verifyRecoveryCode({ code });
  if (error) throw error;
}
```

Someone without a password, who signs in with Google or email links, sends `nonce` in place of `currentPassword`: the code that `baseveo.auth.reauthenticate()` emails them.

**A page that asks for the code protects nothing by itself.** After the password alone, the session already works, at the level `aal1`. The policies of your tables must ask for `aal2`: see [Require a second factor](/docs/guides/row-level-security/require-a-second-factor/).

## Go live

- Add the address of your application to [`CORS_ALLOWED_ORIGINS`](/docs/self-hosting/production/browsers/).
- Set `SITE_URL` to the page that runs `src/session.ts`.
- With SMTP set, sign up with a new address and open the link before you try to write a row.

Next, decide what each person may read and write with [row level security](/docs/guides/row-level-security/).

---
title: "Sign in with Google"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/authentication/README.md"
prev: false
next: false
tableOfContents: false
---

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

---
title: "Authentication"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/authentication/README.md"
prev: false
next: false
tableOfContents: false
description: "Sign people in with a password, an email or Google, and ask for a second factor."
guideSteps: [{"title":"Prepare the application","slug":"prepare-the-application","anchors":[]},{"title":"Sign up with a password","slug":"sign-up-with-a-password","anchors":[]},{"title":"Keep the session","slug":"keep-the-session","anchors":[]},{"title":"Sign in with an email","slug":"sign-in-with-an-email","anchors":[]},{"title":"Sign in with Google","slug":"sign-in-with-google","anchors":[]},{"title":"Add a second factor","slug":"add-a-second-factor","anchors":[]},{"title":"Go live","slug":"go-live","anchors":[]}]
---

Sign people in with a password, a link sent by email or their Google account, keep their session in the browser, then ask for a second factor.

The examples are modules of one TypeScript application, without a framework: call their functions from your own forms and buttons. Tested with Vite 8.4 and `@baseveo/baseveo-js` 0.6.

What each part needs:

| Part | On your machine | On your server |
| --- | --- | --- |
| Password, session, second factor | yes | yes; the second factor needs [`MFA_ENCRYPTION_KEY`](/docs/reference/auth/second-factor/) |
| Address confirmation, links and codes, password reset | no: the local stack of the CLI sends no email | with [an SMTP server](/docs/self-hosting/production/email/) and `SITE_URL` |
| Google | no: the CLI does not pass its settings on | with [its settings](/docs/guides/authentication/sign-in-with-google/) |

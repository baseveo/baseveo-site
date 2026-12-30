---
title: "Send a CAPTCHA token"
editUrl: "https://github.com/Baseveo/baseveo-js/edit/main/README.md"
prev: false
next: false
description: "Show the provider’s widget and send its token with sign-ups and sign-ins."
tableOfContents: false
toolPage: {"examples":[{"language":"ts","code":"let captchaToken: string | undefined;\nconst widget = turnstile.render('#captcha', {\n  sitekey: 'your-site-key',\n  callback: (token: string) => (captchaToken = token),\n});\n\nconst { error } = await baseveo.auth.signUp({ email, password, captchaToken });\nturnstile.reset(widget); // a token works once, even if the call failed"}]}
---

Needs Baseveo v0.16 or later. When the server requires one (`CAPTCHA_PROVIDER`), `getSettings()` gives `captcha: { provider }`, `turnstile` or `hcaptcha`. Show that provider's widget with your site key, then send its token as `captchaToken` with `signUp`, `signInWithPassword`, `signInWithOtp`, `signInAnonymously`, `resetPasswordForEmail` and `resend`. With Turnstile, whose script the page loads from `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`:

`error.details.reason` is `captcha_missing` or `captcha_invalid` when the token is refused. `error.code` is `captcha_unavailable` when the server cannot reach the provider: the request is refused, to be tried again later.

---
title: "CAPTCHA"
editUrl: "https://github.com/Baseveo/baseveo-cli/edit/main/README.md"
prev: false
next: false
tableOfContents: false
---

To try a CAPTCHA locally, add `CAPTCHA_PROVIDER` (`turnstile` or `hcaptcha`) and `CAPTCHA_SECRET`, the provider's secret key, to `baseveo/.env`, then run `start` again. Sign-up, password sign-in, anonymous sign-in and the routes that send emails then require one: see "CAPTCHA" in the README of `baseveo-auth`. Turnstile and hCaptcha publish test keys that work on `localhost`. `CAPTCHA_TIMEOUT` is `5s` by default.

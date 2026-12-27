---
title: "CAPTCHA"
editUrl: "https://github.com/Baseveo/baseveo-auth/edit/main/README.md"
prev: false
next: false
---

The gateway's rate limit slows one address down, not a botnet. With `CAPTCHA_PROVIDER`, the routes that a script could abuse also ask for proof that a CAPTCHA was solved: `POST /signup`, `POST /token?grant_type=password`, `POST /otp`, `POST /anonymous`, `POST /recover` and `POST /resend`. The other routes already need a secret: a refresh token, an authorization code, the link or code of an email, or the `service_role` key.

A request with the `service_role` key needs no CAPTCHA on any route: it comes from Studio or from a server, which have no widget to show.

Two providers are supported, [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) and [hCaptcha](https://docs.hcaptcha.com/). It is off by default, since a CAPTCHA sends the browsers of the users to a third party. The application reads the provider in `GET /settings`, shows its widget with the site key, and sends the token the widget gives as `captcha_token`, in the JSON body:

```bash
curl "$PUBLIC_URL/auth/v1/signup" -H "apikey: $ANON_KEY" -H 'Content-Type: application/json' \
  -d '{"email": "alice@example.com", "password": "correct horse battery staple", "captcha_token": "<token>"}'
```

The token is checked first, before the address, the password or any email, so a refusal reveals nothing about accounts:

| Case | Answer |
| --- | --- |
| No `captcha_token` | 400 `invalid_request`, reason `captcha_missing` |
| Token wrong, expired or already used | 400 `invalid_request`, reason `captcha_invalid` |
| No verdict: provider unreachable, slower than `CAPTCHA_TIMEOUT`, in error, or `CAPTCHA_SECRET` refused | 503 `captcha_unavailable`; the cause is in the logs only |

An outage of the provider therefore stops sign-ups and password sign-ins: letting requests through would let anyone who can cause an outage avoid the CAPTCHA. A token works once, so the application resets its widget after each request, even a failed one. Auth sends the provider the token and its secret key, not the user's IP address. It must be able to reach `challenges.cloudflare.com` or `api.hcaptcha.com` over TLS 1.3. Without a provider, `captcha_token` is ignored.

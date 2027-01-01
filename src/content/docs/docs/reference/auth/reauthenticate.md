---
title: "Request a security code"
editUrl: "https://github.com/Baseveo/baseveo-auth/edit/main/README.md"
prev: false
next: false
description: "Email a code for a sensitive change in this session, in place of the current password."
tableOfContents: false
authOperation: {"method":"POST","path":"/auth/v1/reauthenticate","input":"`Authorization: Bearer <access_token>` header","response":"202; emails a code to the user's address, for the `nonce` of `PUT /user`, `POST /factors` or `POST /recovery-codes` from the same session; see \"Profile\"","fields":[]}
---

## Responses

- `202` emails a code to the user's address, for the `nonce` of `PUT /user`, `POST /factors` or `POST /recovery-codes` from the same session; see [Profile](../profile/)

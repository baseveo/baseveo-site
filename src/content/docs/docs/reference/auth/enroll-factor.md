---
title: "Enroll a factor"
editUrl: "https://github.com/Baseveo/baseveo-auth/edit/main/README.md"
prev: false
next: false
description: "Register an authenticator app. It needs fresh proof of identity. Display the QR code now, then verify the factor."
tableOfContents: false
authOperation: {"method":"POST","path":"/auth/v1/factors","input":"`Authorization` header, `{\"factor_type\": \"totp\", \"friendly_name\", \"issuer\", \"current_password\", \"nonce\"}`","response":"200 and `{\"id\", \"factor_type\", \"friendly_name\", \"totp\": {\"secret\", \"uri\", \"qr_code\"}}`; see \"Second factor\"","fields":["factor_type","friendly_name","issuer","current_password","nonce"]}
---

## Responses

- `200` `{"id", "factor_type", "friendly_name", "totp": {"secret", "uri", "qr_code"}}`; see [Second factor](../second-factor/)

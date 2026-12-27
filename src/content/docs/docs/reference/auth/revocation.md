---
title: "Revocation"
editUrl: "https://github.com/Baseveo/baseveo-auth/edit/main/README.md"
prev: false
next: false
---

A sign-out, a ban, a deletion and a password change are written to PostgreSQL before they are answered.

- **Sessions of server-rendered applications**: every check that starts afterwards refuses them. A request already checked finishes.
- **Sessions with tokens**: the refresh token stops at once, and an access token already issued lasts until it expires (`ACCESS_TOKEN_LIFETIME`).
- **Sign-ins under way**: a change that ends several sessions of a user (password, ban, deletion, sign-out of `others` or `global`) also refuses the sign-ins that had read the user before it, with 400 `invalid_grant`, reason `session_revoked`. Otherwise someone signing in with the old password at that moment would keep a session.

An account change by `service_role` and the end of the sessions are one transaction.

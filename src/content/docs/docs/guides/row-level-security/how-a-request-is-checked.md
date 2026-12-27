---
title: "How a request is checked"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/row-level-security/README.md"
prev: false
next: false
tableOfContents: false
---

Each request runs with one of three roles:

| Role | Who | Policies |
| --- | --- | --- |
| `anon` | a request with the `anon` key and nobody signed in | apply |
| `authenticated` | a signed-in user, [anonymous users](/docs/reference/auth/anonymous-sign-in/) included | apply |
| `service_role` | your own servers, with the secret key | do not apply |

Two things must then agree. A `GRANT` opens the table to the role, and a policy chooses the rows. A new table is closed to `anon` and `authenticated`.

**Enable row level security on every table that you grant to them.** With the grant and without row level security, anyone with the `anon` key gets every row that the grant opens.

A policy knows the person from their access token:

| Function | Gives |
| --- | --- |
| `baseveo.user_id()` | the user's ID, `NULL` when nobody is signed in |
| `baseveo.app_metadata()` | what your servers wrote about the user: use it to decide |
| `baseveo.user_metadata()` | what the user wrote about themselves: never use it to decide |
| `baseveo.aal()` | `aal2` after a second factor, `aal1` otherwise |

The [reference](/docs/reference/rest/making-a-table-accessible/) lists the others.

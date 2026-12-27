---
title: "Audit log"
editUrl: "https://github.com/Baseveo/baseveo-auth/edit/main/README.md"
prev: false
next: false
---

The table `auth.audit_events` keeps what happened to accounts, for whoever investigates an intrusion: one row per event, with

- `id`, which grows, and `occurred_at`, in UTC;
- `event` and `outcome`, `success` or `refused`, then with a `reason`, mostly those of "Errors";
- `actor_type`: `user`, the account's own user; `client`, a request that has not proved who it comes from; `service_role`; or `system`, the service itself. The `service_role` key is shared by Studio and the application's servers, so the log does not tell which person used it;
- `user_id`, the account concerned, when known. It stays after the account is deleted;
- `request_id`, the gateway's, which finds the request in the logs.

| `event` | When |
| --- | --- |
| `sign_up`, `sign_in`, `sign_out` | By any method. Renewing a session is not recorded |
| `session_revoked` | A refresh token was used twice, so its session was ended |
| `password_recovery_requested`, `password_recovery_used` | A reset email was asked for an existing account; its link or code opened a session |
| `password_changed`, `email_confirmed`, `email_change_requested`, `email_changed`, `identity_linked` | By the user, or by `service_role` for the first and the fourth. `identity_linked`: an OAuth account was linked |
| `factor_enrolled`, `factor_verified`, `factor_removed`, `recovery_codes_generated`, `recovery_code_used` | Second factors |
| `user_created`, `user_invited`, `user_updated`, `user_banned`, `user_unbanned`, `user_deleted`, `link_generated` | Administration. `user_updated` covers metadata and a confirmed address. The cleanup records the accounts it deletes, as `system` |
| `admin_access` | Always `refused`: an administration route was called without the `service_role` key |

It never holds a password, a token, a code, an email address, metadata or any other text a client sent. A mistake in a form, such as a password that is too short, is not an event. Reading users is not recorded.

**Failures.** A change and its event are one transaction: if the event cannot be written, the change is undone and the request answers 500. A refusal stands even if its event cannot be written; the service's own logs then say so.

**Reading and exporting.** No route gives the log, not even to `service_role`, whose key too many programs hold. Whoever may run a command in the service's container exports it under the names above, as [JSON Lines](https://jsonlines.org/) or CSV; in CSV, a value that a spreadsheet would run as a formula starts with `'`:

```bash
auth audit export > audit.jsonl
auth audit export --format csv > audit.csv
auth audit export --after 1042 >> audit.jsonl   # only the events after the one of id 1042
```

Whoever controls the database can alter the log. For a copy they cannot reach, run the last command regularly with the last `id` exported and send the result to a storage that only accepts additions; no event is missed or repeated between two exports.

**Retention.** Events are purged after `AUDIT_RETENTION`, 180 days by default: enough to notice an intrusion and trace it back, without keeping data about people longer than that needs. The table accepts no change and no other deletion, not even from the service, and the purge never takes an event of the last 30 days.

**Upgrading** creates the table, empty: earlier events are not rebuilt. An earlier version of the service ignores it.

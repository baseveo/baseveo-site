---
title: "Deploy your migrations"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/production/README.md"
prev: false
next: false
tableOfContents: false
---

`baseveo db push --remote` applies the migrations of your project to the server, and records each one. It reaches Postgres through an SSH tunnel, because the server only publishes it on its own `127.0.0.1`.

First [back up the server](/docs/self-hosting/backup/). Then, on your workstation, open the tunnel and keep it open. If you set `POSTGRES_LOCAL_PORT` on the server, replace the last `5432` with it.

```bash
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:54329:127.0.0.1:5432 user@server
```

In another terminal, from the folder of your project, enter the `API_DB_PASSWORD` of the server's `compose/.env`, look at the list of pending migrations, then apply it:

```bash
read -rs API_DB_PASSWORD
export BASEVEO_DB_URL="postgres://baseveo_api:$API_DB_PASSWORD@127.0.0.1:54329/baseveo?sslmode=disable"
baseveo db push --remote --dry-run
baseveo db push --remote
```

`sslmode=disable` is for this address only: SSH already encrypts the connection. Run the dry run once more: it must list no pending migration. [In production](/docs/reference/cli/production/) explains what the command checks and when it refuses.

### From your CI

The commands are the same, with `--yes` after `--remote` since nobody answers the question. Keep `BASEVEO_DB_URL` and the private SSH key in the secrets of the CI. Give it an SSH key of its own, that can open this tunnel and nothing else. In `~/.ssh/authorized_keys` on the server:

```text
restrict,port-forwarding,permitopen="127.0.0.1:5432" ssh-ed25519 AAAA... ci
```

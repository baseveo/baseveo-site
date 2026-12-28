---
title: "Configuration"
editUrl: "https://github.com/Baseveo/baseveo-storage/edit/main/README.md"
prev: false
next: false
---

| Variable | Default | Role |
| --- | --- | --- |
| `DATABASE_URL` | required | The login role requests run from: `NOINHERIT`, a member of `anon`, `authenticated` and `service_role` and of nothing else, owning nothing (checked at start-up). A `RESET ROLE` in a project's policy then stops at this role. `baseveo-infra` creates it as `baseveo_authenticator`; the `baseveo-rest` README shows the two statements |
| `OWNER_DATABASE_URL` | required | The owner of the `storage` schema (`baseveo_platform` in `baseveo-infra`): runs the migrations, and the service's own queries that run no project SQL (signed links, upload tokens, public files, orphan files). On first start it needs the right to create the request roles. When it is not the owner of the database, it must be a member of it: the migrations hand `storage.objects` to the database owner, who writes the project's policies |
| `GATEWAY_SECRET` | required | The service's own secret, which the gateway sends in `X-Baseveo-Gateway-Secret`; at least 32 bytes. Without it, every route except `/healthz` and `/readyz` answers 401 |
| `STORAGE_BACKEND` | `disk` | Where file contents are kept: `disk`, or `s3` for a [remote store](../remote-store/) |
| `STORAGE_PATH` | `/data` | Folder for file contents, or with `s3` for the uploads on their way to the bucket |
| `MAX_FILE_SIZE` | `52428800` (50 MiB) | Maximum file size, in bytes |
| `STATEMENT_TIMEOUT` | `10s` | Maximum duration of an SQL query |
| `PORT` | `8004` | Listening port |

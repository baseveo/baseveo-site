---
title: "Audit log"
editUrl: "https://github.com/Baseveo/baseveo-infra/edit/main/README.md"
prev: false
next: false
tableOfContents: false
---

Auth keeps the sign-ins, the recoveries, the changes to accounts and the administration operations, for 180 days unless `AUDIT_RETENTION` says otherwise. Only a command in its container reads them:

```bash
docker compose -f compose/docker-compose.yml exec -T auth /auth audit export --format csv > audit.csv
```

The events, their fields and how to keep a copy out of the server's reach are in "Audit log" of the README of `baseveo-auth`.

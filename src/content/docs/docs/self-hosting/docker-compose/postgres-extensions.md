---
title: "Postgres extensions"
editUrl: "https://github.com/Baseveo/baseveo-infra/edit/main/README.md"
prev: false
next: false
tableOfContents: false
---

The stack builds its Postgres from `compose/postgres/Dockerfile`: a named minor version of Postgres 18 with `pgvector` (`vector`) and `pg_cron`. `pgcrypto`, `uuid-ossp` and `pg_stat_statements` come with Postgres. None is enabled: a project enables the ones it needs, as the superuser.

```bash
docker compose -f compose/docker-compose.yml exec postgres psql -U baseveo -d baseveo -c 'CREATE EXTENSION vector'
```

`pg_stat_statements` and `pg_cron` are loaded at start (`shared_preload_libraries`), and `pg_cron` runs its jobs in the `baseveo` database. On a volume created with any version of Postgres 18, `up --build` is enough, also to get the fixes of a new minor version: the data does not change.

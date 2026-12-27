---
title: "Go live"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/files/README.md"
prev: false
next: false
tableOfContents: false
---

- Run `scripts/create-buckets.mjs` with the address and the `service_role` key of your server, and push the migration with `baseveo db push --remote`.
- A reverse proxy in front of the server has its own size limit: raise it with that of your buckets.
- [Back up the files with the database](/docs/self-hosting/backup/): one without the other is not enough.

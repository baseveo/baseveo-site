---
title: "Data on disk"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/production/README.md"
prev: false
next: false
tableOfContents: false
---

Postgres keeps the database in the `baseveo_postgres-data` volume, the storage service the uploaded files in `baseveo_storage-data`, and Caddy its certificates in `baseveo_caddy-data`. Docker keeps volumes under `/var/lib/docker/volumes`: watch that disk's free space, as [Monitoring](/docs/self-hosting/production/disk/) explains. `docker compose down` keeps them; `docker compose down -v` deletes them, data included.

With [files in an S3 bucket](/docs/self-hosting/production/files-in-an-s3-bucket/), `baseveo_storage-data` only holds the uploads in progress.

The space of a deleted or replaced file is free a little over an hour later, on the disk as in a bucket, so that the downloads under way can end.

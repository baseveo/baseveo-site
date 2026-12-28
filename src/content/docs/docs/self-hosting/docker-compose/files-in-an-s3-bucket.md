---
title: "Files in an S3 bucket"
editUrl: "https://github.com/Baseveo/baseveo-infra/edit/main/README.md"
prev: false
next: false
tableOfContents: false
---

By default, uploaded files are in the `storage-data` volume of the server. To keep them in a private bucket of AWS S3, Cloudflare R2 or another S3 service, from the `backend` profile up, set in `compose/.env`:

```bash
STORAGE_BACKEND=s3
# Empty for AWS. For R2: https://<account>.r2.cloudflarestorage.com, with the region auto.
S3_ENDPOINT=
S3_REGION=eu-west-3
S3_BUCKET=<bucket>
# Optional folder in the bucket, with a slash at the end.
S3_PREFIX=baseveo/
S3_ACCESS_KEY_ID=<key limited to this bucket>
S3_SECRET_ACCESS_KEY=<its secret>
```

Only Storage gets these values, and it refuses to start when one is missing. The [Storage README](https://github.com/Baseveo/baseveo-storage#remote-store) gives the rights that the key needs, and the services it was tested with.

- **Choose before the first file.** Changing the setting moves nothing: the files already sent stay where they are and answer 404, and `compose/backup.sh` only saves the current store.
- **One Baseveo per bucket and prefix.** Never start a copy of the server, for a test for example, with the bucket of the original.
- **The volume stays**, for the uploads on their way to the bucket: keep room for those in progress.
- **Backups do not hold the files**, see [With an S3 bucket](/docs/self-hosting/docker-compose/backup-and-restore/#with-an-s3-bucket).

---
title: "Remote store"
editUrl: "https://github.com/Baseveo/baseveo-storage/edit/main/README.md"
prev: false
next: false
---

With `STORAGE_BACKEND=s3`, contents are kept in a bucket that speaks the S3 protocol, and the API answers the same. The service refuses to start when a required variable is missing or badly written.

| Variable | Default | Role |
| --- | --- | --- |
| `S3_ENDPOINT` | AWS | URL of the store, without the bucket. `https://<account>.r2.cloudflarestorage.com` for Cloudflare R2 |
| `S3_REGION` | required | Region of the bucket; `auto` for R2 |
| `S3_BUCKET` | required | The bucket, which must exist and stay private |
| `S3_PREFIX` | none | Folder for the files in the bucket, such as `baseveo/` |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | required | Credentials limited to this bucket: list it and its unfinished uploads, read, write and delete its files |

- **One database per bucket and prefix.** The service deletes the files that its database does not know: two Baseveo that share a bucket and a prefix would delete each other's.
- **Changing the store moves nothing.** The files already sent stay where they are, and answer 404 until they are copied. There is no copy command yet.
- **Tested with** [Versity S3 Gateway](https://github.com/versity/versitygw) only. AWS S3 and Cloudflare R2 are the targets, but have not been tested yet.
- An upload is first received whole in `STORAGE_PATH`, which needs room for the uploads in progress, then sent with a checksum. Over 16 MiB, it goes in parts, one after the other. Sending it may take 50 minutes at most.
- A download reads the bucket through the service, which checks the policies. If the connection to the bucket breaks, it goes on from the same byte.
- In a bucket with versions, a deleted file stays as an old version, and is paid for, until a lifecycle rule of the bucket deletes it.
- Backups of the database do not hold the files of the bucket.

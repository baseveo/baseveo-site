---
title: "With an S3 bucket"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/backup/README.md"
prev: false
next: false
tableOfContents: false
---

When the [files are in an S3 bucket](/docs/self-hosting/production/files-in-an-s3-bucket/), they stay there. `compose/backup.sh` saves the database, without stopping Storage, and writes the name of the bucket in the backup, never its key.

### Protect the bucket

A file deleted from the bucket is lost, whatever backups of the database you have. And a restored database still lists the files deleted since its backup: they answer 404. Keep deleted files for at least as long as your oldest backup:

- **AWS S3**: turn on versioning, with a lifecycle rule that deletes the old versions after that time. Until then, you pay for them.
- **Cloudflare R2** has no versions: copy the bucket on a schedule to another one, or elsewhere, with a tool such as [rclone](https://rclone.org). `rclone copy` keeps in the copy what was deleted from the original; `rclone sync` does not.

Copy the object `baseveo-database` along with the files. It says which database the bucket belongs to.

### Restore in front of a bucket

Follow [Restore](/docs/self-hosting/backup/restore/), with these changes:

1. **Stop the former server for good** first: two servers must never use the same bucket.
2. **Set `S3_MAX_ORPHANS=0`** in `compose/.env`. The restored database does not know the files sent since its backup, and Storage could delete them. `compose/restore.sh` refuses to start without it.
3. **Compare the bucket** that `compose/restore.sh --check` prints with the one you expect. Then restore and start the stack.
4. **Look for the files sent since the backup:**
   ```bash
   docker compose logs storage | grep 'orphan files kept'
   ```
   No line, once Storage has gone through the bucket, means that there are none, except maybe in the last hour, which it does not count. Otherwise, copy those you need out of the bucket. Their names there are IDs, not the names your users gave, so go by date:
   ```bash
   aws s3api list-objects-v2 --bucket my-bucket --prefix baseveo/ \
     --query "Contents[?LastModified>='2026-12-10T03:00:00'].[LastModified, Size, Key]" --output table
   ```
   For R2, add `--endpoint-url https://<account>.r2.cloudflarestorage.com`.
5. **Empty `S3_MAX_ORPHANS`** and run `docker compose up -d`. Storage deletes the files that the database does not know, or logs that there are too many and keeps them.

A backup made with the files on the disk cannot be restored to a bucket, nor the other way round.

### The bucket itself is lost

From your copy, put the files in a new bucket, `baseveo-database` included, and write its name in `compose/.env` before you start the stack. If you also restore the database, `compose/restore.sh` warns that the backup names another bucket: this is expected.

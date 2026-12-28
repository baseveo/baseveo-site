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
| `S3_MAX_ORPHANS` | 5%, or 10 files when that is more | How many orphan files one search may delete from the bucket: a number such as `50`, a share of the files such as `2%`, or `0` for none. See [below](https://github.com/Baseveo/baseveo-storage#files-that-the-database-does-not-know) |

- **One database per bucket and prefix.** The service deletes the files that its database does not know, and recognizes its own bucket by a [mark](https://github.com/Baseveo/baseveo-storage#files-that-the-database-does-not-know). Two Baseveo cannot share a bucket and a prefix: only the first one would clean its files. A copy of a database has the same mark, so never start one, for a test for example, with the bucket of the original.
- **Changing the store moves nothing.** The files already sent stay where they are, and answer 404 until they are copied. There is no copy command yet.
- **Tested with** [Versity S3 Gateway](https://github.com/versity/versitygw) only. AWS S3 and Cloudflare R2 are the targets, but have not been tested yet.
- An upload is first received whole in `STORAGE_PATH`, which needs room for the uploads in progress, then sent with a checksum. Over 16 MiB, it goes in parts, one after the other. Sending it may take 50 minutes at most, and the answer only comes then: the gateway waits an hour (`STORAGE_UPSTREAM_TIMEOUT`), and a reverse proxy in front of it must wait as long.
- A download reads the bucket through the service, which checks the policies. If the connection to the bucket breaks, it goes on from the same byte.
- In a bucket with versions, a deleted file stays as an old version, and is paid for, until a lifecycle rule of the bucket deletes it.
- Backups of the database do not hold the files of the bucket.

#### Files that the database does not know

A bucket outlives the server: the database in front of it may be empty, or restored from a backup older than the files. The search for [orphan files](../deleted-and-orphan-files/) would then delete files that are still needed, so it first compares the two. The database holds a random identifier, which its backups keep, and the service writes it in the bucket too, in the object `baseveo-database` under `S3_PREFIX`.

| The bucket has | The search |
| --- | --- |
| the mark of this database | deletes the orphans, up to `S3_MAX_ORPHANS` |
| no mark, and no file that the database does not know | writes the mark, then goes on |
| no mark, and files that the database does not know | deletes nothing |
| the mark of another database | deletes nothing |
| more orphans than the limit | deletes nothing |

When it deletes nothing, unfinished uploads stay too. The service goes on answering, and logs the error `orphan files kept, the files of the store do not match the database` at each search, with what to do. When the bucket or the database does not answer, it deletes nothing either and tries again at the next search.

**Choosing the limit.** `S3_MAX_ORPHANS` is yours to set:

- A low one protects better after the restore of an older backup, but stops the cleaning more often, when many files are really orphans.
- With `0`, no file is ever deleted as an orphan without you: the log gives their number, and they take up space until you start the service once with a higher limit. Files deleted through the API still go, an hour later.
- With `100%`, there is no limit: only the mark protects the files.

**Restoring the database**, in this order:

1. Stop the service. When the backup is older than some files of the bucket, delete the object `baseveo-database`: files sent since the backup would otherwise pass for orphans, and be deleted when they are under the limit. With `S3_MAX_ORPHANS=0`, you can skip this.
2. Restore the database, then start the service. A server started before the restore deletes nothing, and cleans again by itself once its database is back.
3. If you deleted the mark, the log says how many files the database does not know. Copy those you need elsewhere, then write the identifier that the log gives in `baseveo-database`. The next search deletes the unknown files; over the limit, it also needs a higher `S3_MAX_ORPHANS`, for one start.

```bash
printf %s "<identifier>" | aws s3 cp - "s3://<bucket>/<prefix>baseveo-database"
```

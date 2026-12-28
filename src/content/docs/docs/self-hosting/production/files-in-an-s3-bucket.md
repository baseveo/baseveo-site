---
title: "Files in an S3 bucket"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/production/README.md"
prev: false
next: false
tableOfContents: false
---

Skip this chapter to keep the uploaded files on the server's disk, the default.

From v0.16.0, they can go to a private bucket of AWS S3, Cloudflare R2 or another S3 service instead. The disk of the server then no longer grows with them. The database keeps their names, their owners and your policies, and the API answers the same. An earlier release ignores these settings and writes to the disk.

It is tested with [Versity S3 Gateway](https://github.com/versity/versitygw). AWS S3 and Cloudflare R2 have not been tested yet: try yours with test files first.

**Choose before the first file.** Changing the store later moves nothing: the files already sent answer 404, and there is no command to copy them.

1. **Create a private bucket** for this Baseveo alone. Two installs must never share a bucket and a prefix. Above all, never start a copy of the database, for a test, with the original's bucket: it could delete files that the original still needs.
2. **Create a key limited to this bucket.** On R2, an API token with "Object Read & Write" on this bucket only. On AWS, a user with this policy:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": ["s3:ListBucket", "s3:ListBucketMultipartUploads"],
         "Resource": "arn:aws:s3:::my-bucket"
       },
       {
         "Effect": "Allow",
         "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:AbortMultipartUpload"],
         "Resource": "arn:aws:s3:::my-bucket/*"
       }
     ]
   }
   ```
3. **Fill in `compose/.env`:**
   ```bash
   STORAGE_BACKEND=s3
   S3_ENDPOINT=
   S3_REGION=eu-west-3
   S3_BUCKET=my-bucket
   S3_PREFIX=baseveo/
   S3_ACCESS_KEY_ID=
   S3_SECRET_ACCESS_KEY=
   ```

   For AWS, leave `S3_ENDPOINT` empty and give the region of the bucket. For R2, use `S3_ENDPOINT=https://<account>.r2.cloudflarestorage.com` and `S3_REGION=auto`.

   `S3_PREFIX` is optional: a folder in the bucket, with a slash at the end.
4. **[Start](/docs/self-hosting/production/start/) the stack**, then upload a file and download it. Storage does not start when a value is missing, and is not `healthy` when the bucket does not answer or refuses the key: `docker compose logs storage` says why.

Then [protect the bucket](/docs/self-hosting/backup/with-an-s3-bucket/#protect-the-bucket): `compose/backup.sh` does not copy its files.

Keep some free disk for the uploads in progress: each file is received whole on the server before it goes to the bucket.

### Files that the database does not know

A hard stop in the middle of an upload can leave a file in the bucket that the database does not know. Storage looks for these files at startup, then once a day, and deletes them. It deletes none when the bucket seems to belong to another database, or when there are too many: more than 5 % of the files, and more than 10. It then logs `orphan files kept` and goes on serving files.

`S3_MAX_ORPHANS` changes this limit: a number such as `50`, a share such as `2%`, or `0` to never delete any. The [storage reference](/docs/reference/storage/remote-store/) gives every case.

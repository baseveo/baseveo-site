# Backup and restore

A Baseveo install keeps its data in two places that only make sense together: the Postgres database, which includes the metadata of every file in `storage.objects`, and the contents of the files, which the storage service writes to its own volume (`STORAGE_PATH`). A backup takes both at the same moment. With [files in an S3 bucket](#with-an-s3-bucket), it takes the database only: the bucket needs its own protection. A third piece is not data but is needed to use it: `compose/.env`.

| What | Where | Backed up by |
| --- | --- | --- |
| Database: every schema (`public` and those of the services, with their migration history), rows, policies, privileges and the realtime publication | Compose volume mounted at `/var/lib/postgresql` | `compose/backup.sh` |
| Uploaded files, on the server's disk | Compose volume mounted at `/data` | `compose/backup.sh` |
| Uploaded files, in an S3 bucket | The bucket | you: see [Protect the bucket](#protect-the-bucket) |
| Keys and passwords | `compose/.env` | you, once and after each change: see [Production install](/docs/self-hosting/production/#secrets) |

`compose/.env` is not in the backup folder on purpose: keep it apart, in a password manager or another vault. Without it, a restored install needs a new `JWT_SIGNING_KEY`, which makes every access token already issued invalid, and loses every enrolled second factor for good (new `MFA_ENCRYPTION_KEY`). After a [rotation of the MFA key](/docs/self-hosting/production/secrets/#rotate-the-mfa-key), keep the old key next to the backups taken before it: restoring one of them needs it back.

## Back up

From the tagged Infra checkout with the stack running, repeat the [release exports](/docs/self-hosting/production/#get-the-release) for this shell. Scheduled jobs also need these values. Use Linux with Bash, jq, flock, cmp and sha256sum. Keep the same Docker context, working directory, Compose files and profiles throughout. Postgres must be running. For local Storage, keep its container present, even if stopped. Both mounts must be distinct local volumes managed by this Compose project. If you changed where the files are kept, run `docker compose up -d` first: the scripts stop when the Storage container does not match `compose/.env`. A profile that explicitly disables Storage can back up just Postgres if no Storage container or `storage.objects` table remains. In that case the scripts use a checksummed `storage.disabled` marker in place of `storage.tar`. Use the same mode for restore.

```bash
compose/backup.sh
```

The script writes `backups/<UTC date and time>/` (or the folder given as its argument), readable by its owner only:

- `database.dump`: `pg_dump` of the `baseveo` database, custom format, taken by the superuser;
- `storage.tar`: the contents of the storage volume, or `storage.s3`, the name of the bucket, when the [files are in one](#with-an-s3-bucket);
- `SHA256SUMS`: their checksums.

When the files are on the disk and Storage is running, the script stops it temporarily, so that no file is added or deleted between the database dump and the copy of the files: the `/storage/v1` routes answer an error for that time, a few seconds for a small install, longer with many files. Everything else keeps working. The dump itself is consistent: Postgres takes it from a snapshot, while the other services keep writing.

The script leaves a previously stopped Storage alone. Otherwise it restarts Storage and checks that the service can read buckets from Postgres. It publishes `SHA256SUMS` only after success. Copy off-site only complete backups from successful runs.

After an interruption or a failed restart, check `docker compose ps -a` and review `docker compose logs storage` privately. If Storage was running, run `docker compose start storage` and download a known file through the gateway. A host crash or forced kill can prevent automatic restart. Preserve the previous good backup and retry in a new folder. Avoid concurrent operations, including from separate checkouts.

The backup holds your users' data, password hashes and sessions included: protect it as well as the database itself.

## Every day, and off the server

A backup that stays on the server is lost with it. Schedule the script, and copy the folder elsewhere: another server, or an object storage bucket of another provider or region, encrypted. Tools such as [restic](https://restic.net) or [Borg](https://www.borgbackup.org) encrypt, deduplicate and prune old copies. For example, with cron, every night at 3:00 with retention managed separately:

```bash
# crontab -e of the account that runs Baseveo
0 3 * * * cd /srv/baseveo/baseveo-infra && export COMPOSE_FILE=compose/docker-compose.yml:compose/docker-compose.production.yml:compose/docker-compose.release.yml && BASEVEO_VERSION=$(git describe --tags --exact-match --match 'v[0-9]*' HEAD) && export BASEVEO_VERSION && mkdir -p backups && compose/backup.sh >>backups/backup.log 2>&1
```

then copy `backups/` off the server with your tool of choice, after the backup.

### Losing at most the last day

`pg_dump` takes a picture of the database: whatever was written after the last backup is lost when you restore it. If losing a day is too much, back up more often, or set up continuous archiving of the Postgres write-ahead log with a tool such as [pgBackRest](https://pgbackrest.org) or [WAL-G](https://github.com/wal-g/wal-g), which restores to any point in time. That requires changing the Postgres configuration of the Compose file, and is not covered here; keep backing up the storage files as above, or [protecting their bucket](#protect-the-bucket).

### What the backup does not contain

- Postgres roles you created yourself, and settings made with `ALTER DATABASE` or `ALTER ROLE`: `pg_dump` saves one database, not the server. The roles Baseveo uses are recreated from `compose/.env` on restore. If you created roles, save them with `pg_dumpall --roles-only` and recreate them before restoring.
- The files of an [S3 bucket](#with-an-s3-bucket), and its credentials, which are in `compose/.env`.
- Caddy's certificates (the `caddy-data` volume): Caddy requests new ones on a new server.

## Restore

`compose/restore.sh` loads a backup into a stack that is stopped and has no volumes yet: a new server, or the same one after its volumes were removed. It never deletes anything itself. When the files are in an S3 bucket, read [how the steps change](#restore-in-front-of-a-bucket) first.

1. **Prepare a fresh host** with the matching Infra tag and saved `compose/.env`, including every MFA key in use when the backup was taken: auth refuses to start without one, and names it. Follow [Production install](/docs/self-hosting/production/) through the environment exports. Keep the original host and volumes intact. Use an isolated test domain and test mail delivery during drills.
2. **Prepare the images** without starting the application. Check the Docker context and directory. The target must have no project containers or existing data volumes. Run the read-only check and compare the project and both volume names with your intended destination. An exported `COMPOSE_PROJECT_NAME` overrides the value in `compose/.env`, and an explicit volume name can be independent of the project. Avoid printing the full Compose configuration because it contains secrets.
   ```bash
   compose/restore.sh --check backups/20261210T030000Z
   docker compose pull --ignore-buildable
   docker compose build postgres
   ```
3. **Restore:**
   ```bash
   compose/restore.sh backups/20261210T030000Z
   ```
   The script recomputes the complete checksum manifest for the selected profile, starts Postgres on a new volume, which creates the database users from `compose/.env`, loads the dump in one transaction, then extracts the files into a new storage volume when enabled. Use only a trusted backup. Checksums detect corruption but do not authenticate the sender. Keep the configuration unchanged and prevent concurrent operations. After a failure or interruption, preserve partial volumes for inspection and retry on a fresh target.
4. **Start the stack** as usual, `docker compose up -d`, and check it: `docker compose ps`, a sign-in, a table read through `/rest/v1`, a file download through `/storage/v1`.

The services find their migrations already applied, and apply only those of a newer release if you restored into one. A backup can be restored into the same release or a later one, never an earlier one.

## With an S3 bucket

When the [files are in an S3 bucket](/docs/self-hosting/production/files-in-an-s3-bucket/), they stay there. `compose/backup.sh` saves the database, without stopping Storage, and writes the name of the bucket in the backup, never its key.

### Protect the bucket

A file deleted from the bucket is lost, whatever backups of the database you have. And a restored database still lists the files deleted since its backup: they answer 404. Keep deleted files for at least as long as your oldest backup:

- **AWS S3**: turn on versioning, with a lifecycle rule that deletes the old versions after that time. Until then, you pay for them.
- **Cloudflare R2** has no versions: copy the bucket on a schedule to another one, or elsewhere, with a tool such as [rclone](https://rclone.org). `rclone copy` keeps in the copy what was deleted from the original; `rclone sync` does not.

Copy the object `baseveo-database` along with the files. It says which database the bucket belongs to.

### Restore in front of a bucket

Follow [Restore](#restore), with these changes:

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

## Test your restores

A backup you never restored is a hope. Rehearse the full [restore procedure](#restore) on an isolated host after installation and regularly thereafter. With an S3 bucket, use a copy of the bucket: never the original, which the running server uses. Compare file hashes, sign in with a test account, exercise MFA and verify the same policies and rows. Record the recovery time and the age of the restored data. Keep test data isolated until the drill is complete.

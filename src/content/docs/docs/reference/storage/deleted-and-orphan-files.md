---
title: "Deleted and orphan files"
editUrl: "https://github.com/Baseveo/baseveo-storage/edit/main/README.md"
prev: false
next: false
---

Below, the store is `STORAGE_PATH`, or the bucket.

When a file is replaced or deleted, nobody can reach its former contents any more, but they stay in the store for an hour, so that a download under way ends whole. The service looks every 5 minutes for those to delete, listed in the internal table `storage.file_removals`. Their space is therefore free a little over an hour later, or at the next start if the service is stopped meanwhile. A file that cannot be deleted stays listed, is tried again each time, and logs `deleted files not all removed`.

At start, then once a day, the service also deletes the orphan files of the store written more than an hour ago: contents no object points to, left by a hard stop between writing a file and recording it or by a removal that could not be listed, and the temporary files, or the parts already in the bucket, of interrupted uploads. The hour spares an upload in progress, which writes its file before recording its row. In a bucket, the search first makes sure that the files [belong to this database](https://github.com/Baseveo/baseveo-storage#files-that-the-database-does-not-know).

The search lists the store progressively and asks the database about 1000 files at a time, so its memory does not grow with the number of files. A file is only deleted once the database has answered that nothing points to it: when a query fails or takes more than 30 seconds, its 1000 files stay, and the search goes on with the next ones, or gives up after 3 failures in a row. In a bucket, it counts the orphans before it deletes any, and one failure while counting puts it off to the next search. A file that cannot be deleted does not keep the others from being so. A stop of the service interrupts the search between two batches; the one at the next start goes through all the files again.

Each search that removed files, failed or was interrupted logs a line:

| Field | Meaning |
| --- | --- |
| `checked` | contents looked up in the database |
| `removed` | files deleted, temporary ones included |
| `skipped` | contents left alone because the database did not answer |
| `failed` | orphans the service could not delete: check the owner and the permissions of the files in `STORAGE_PATH`, or the permissions of the credentials on the bucket |
| `duration` | time taken |
| `error` | the first failure, with `orphan files not all removed`, or why the files were left, with `orphan files kept` |

`skipped` and `failed` files only take up space: the next search tries again. `go test -tags integration -run '^$' -bench FileIDs ./internal/disk` measures the time and memory on directories of 10,000 and 100,000 files.

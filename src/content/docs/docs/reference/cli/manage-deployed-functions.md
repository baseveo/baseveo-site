---
title: "Manage deployed functions"
editUrl: "https://github.com/Baseveo/baseveo-cli/edit/main/README.md"
prev: false
next: false
tableOfContents: false
---

These commands act on the local stack, or with `--remote` on a server:

| Command | |
| --- | --- |
| `baseveo functions list` | the deployed functions, with their access, active version and state |
| `baseveo functions versions <name>` | the kept versions, and which one is active; `rollback <name> --version <n>` goes back to one of them |
| `baseveo functions logs [name]` | the last calls that wrote something or failed, and those in the background; `--failed` keeps the failures, `--limit` takes up to 200 calls (20 by default) and `--follow` goes on with the next ones |
| `baseveo functions disable <name>` | refuses its calls with 404 and keeps the function; `enable <name>` accepts them again |
| `baseveo functions download <name>` | writes the sources of the active version, or of `--version <n>`, in `baseveo/functions`. If a file there differs, nothing is written |
| `baseveo functions delete <name>` | deletes the function with its versions, secrets and records, after a confirmation that `--yes` skips. Your files stay |

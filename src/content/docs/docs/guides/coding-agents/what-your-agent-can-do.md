---
title: "What your agent can do"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/coding-agents/README.md"
prev: false
next: false
tableOfContents: false
---

| Tool | Lets the agent |
| --- | --- |
| `docs` | search this documentation, at the version of your CLI |
| `schema` | read the tables, functions, grants and policies of your database |
| `check` | find what bypasses row level security, and what its policies forgot |
| `test_access` | try its policies on sample rows, as a visitor, a user or an administrator, then undo everything |
| `query` | read rows, in a read-only transaction |
| `migrations` | see which migrations are applied, pending or changed |
| `status` | find the URLs and the `anon` key |
| `function_logs` | read what your edge functions wrote |

To change something, the agent uses the CLI like you: it writes a migration, then runs `baseveo db push` in its terminal, under the permissions that you give it.

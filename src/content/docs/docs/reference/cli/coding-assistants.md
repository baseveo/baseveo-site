---
title: "Coding assistants"
editUrl: "https://github.com/Baseveo/baseveo-cli/edit/main/README.md"
prev: false
next: false
tableOfContents: false
---

`baseveo mcp` gives a coding assistant what it needs to write correct code for Baseveo, through the [Model Context Protocol](https://modelcontextprotocol.io): the documentation at the version of the CLI, the real schema of the project, and the means to check its own policies.

With Claude Code, at the root of the project:

```bash
claude mcp add --scope project baseveo -- npx baseveo mcp
```

Other assistants take the same command in their settings, often in this form:

```json
{ "mcpServers": { "baseveo": { "command": "npx", "args": ["baseveo", "mcp"] } } }
```

An assistant that does not start its servers in the project's folder needs `"--workdir", "/path/to/project"` too.

| Tool | Gives |
| --- | --- |
| `docs` | The pages of the documentation that answer a question, without the network |
| `check` | Mistakes in the exposed schema: tables, views and functions that bypass row level security, policies that trust `user_metadata`, missing grants or policies, foreign keys without an index, each with its fix |
| `status` | Services, URLs and the anon key |
| `schema` | The SQL of the application's schemas: tables, functions, grants and policies, as `db dump` writes it |
| `migrations` | Each migration and its state: applied, pending, changed, missing or unverified |
| `query` | The result of one statement, in a read-only transaction |
| `test_access` | What statements give as `anon`, given users or `service_role`, under row level security, on sample rows, then rolled back |
| `function_logs` | The last calls of the edge functions, as `functions logs` prints them |

`test_access` answers questions such as "can Alice change Bob's row?". The assistant gives the sample rows, then one case per person: each case starts from the same rows, accepts writes, and can verify as the owner of the tables what really changed. `UPDATE 0` means that the policies hid the row. The user IDs need not be those of existing users.

- **Local only**: no tool reaches a server, whatever `BASEVEO_DB_URL` and `BASEVEO_URL` hold.
- **Nothing changes**: Postgres itself refuses writes in `query` and rolls back `test_access`. Only the values a sequence gave are not taken back. To change the schema, the assistant writes a migration and runs `baseveo db push` like you, under the permissions you give its terminal.
- **No secret in the answers**: neither the `service_role` key nor a password. The rows of your local database do go to the assistant, and to the company that runs its model: do not load production data there.
- **Limits**: 100 rows by default and 1000 at most, 100 kB, and 10 seconds per statement.

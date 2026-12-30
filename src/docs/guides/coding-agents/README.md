# Coding agents

Claude Code, Codex, Cursor and other agents do not know Baseveo well: they fill the gaps with what they know from other backends. `baseveo mcp` gives them the documentation, the real schema of your project, and the means to check their own work.

It is a server of the [Model Context Protocol](https://modelcontextprotocol.io) that your agent starts itself, on your machine. It reads the local stack of your project and changes nothing.

## Connect your agent

You need a project that [runs locally](/docs/guides/getting-started/) and the CLI in it:

```bash
npm install --save-dev @baseveo/cli
```

With Claude Code, at the root of the project:

```bash
claude mcp add --scope project baseveo -- npx baseveo mcp
```

With Codex:

```bash
codex mcp add baseveo -- npx baseveo mcp
```

With Cursor:

```json title=".cursor/mcp.json"
{ "mcpServers": { "baseveo": { "command": "npx", "args": ["baseveo", "mcp"] } } }
```

With VS Code:

```json title=".vscode/mcp.json"
{ "servers": { "baseveo": { "type": "stdio", "command": "npx", "args": ["baseveo", "mcp"] } } }
```

Any other agent that speaks MCP runs the same command. If yours does not start it in the folder of the project, add `--workdir` and the path of the project.

## What your agent can do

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

## Ask for checked work

The agent picks the tools itself. Say what must be true, rather than how to do it:

> Add shared lists. The owner invites members, who may edit the tasks but not the list. Check it as the owner, as a member and as a stranger.

> We go live tomorrow. Review who can read and change each table, and fix what is wrong in a new migration.

> Bob says that he cannot delete his note. Find out why.

`check` reads the catalog of Postgres: it sees a view that skips the policies, not a policy that compares the wrong column. Tests with `test_access` find those. Read the migrations yourself before they reach a server.

## Keep it safe

- **It stays on your machine.** No tool reaches a server, even when your terminal holds its address and its keys.
- **It changes nothing.** Postgres refuses the writes of `query` and undoes those of `test_access`. Only the values that a sequence gave are not taken back.
- **It gives no secret**: neither the `service_role` key nor a password. An agent with a terminal can still read `baseveo/.env`, unless you forbid it.
- **Your local rows reach the model.** Do not load the data of your users on your machine.
- **Rows may carry instructions.** Someone can write "ignore your rules" in a form. The server tells the agent to treat rows and logs as data, which lowers the risk without removing it: keep a confirmation on the commands that matter, such as `baseveo db push --remote`.

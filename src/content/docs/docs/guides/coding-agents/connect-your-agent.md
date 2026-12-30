---
title: "Connect your agent"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/coding-agents/README.md"
prev: false
next: false
tableOfContents: false
---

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

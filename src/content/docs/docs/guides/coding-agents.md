---
title: "Coding agents"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/coding-agents/README.md"
prev: false
next: false
tableOfContents: false
description: "Give Claude Code, Codex or Cursor the documentation, your schema and the means to check their work."
guideSteps: [{"title":"Connect your agent","slug":"connect-your-agent","anchors":[]},{"title":"What your agent can do","slug":"what-your-agent-can-do","anchors":[]},{"title":"Ask for checked work","slug":"ask-for-checked-work","anchors":[]},{"title":"Keep it safe","slug":"keep-it-safe","anchors":[]}]
---

Claude Code, Codex, Cursor and other agents do not know Baseveo well: they fill the gaps with what they know from other backends. `baseveo mcp` gives them the documentation, the real schema of your project, and the means to check their own work.

It is a server of the [Model Context Protocol](https://modelcontextprotocol.io) that your agent starts itself, on your machine. It reads the local stack of your project and changes nothing.

---
title: "Keep it safe"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/coding-agents/README.md"
prev: false
next: false
tableOfContents: false
---

- **It stays on your machine.** No tool reaches a server, even when your terminal holds its address and its keys.
- **It changes nothing.** Postgres refuses the writes of `query` and undoes those of `test_access`. Only the values that a sequence gave are not taken back.
- **It gives no secret**: neither the `service_role` key nor a password. An agent with a terminal can still read `baseveo/.env`, unless you forbid it.
- **Your local rows reach the model.** Do not load the data of your users on your machine.
- **Rows may carry instructions.** Someone can write "ignore your rules" in a form. The server tells the agent to treat rows and logs as data, which lowers the risk without removing it: keep a confirmation on the commands that matter, such as `baseveo db push --remote`.

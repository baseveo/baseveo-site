---
title: "Ask for checked work"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/coding-agents/README.md"
prev: false
next: false
tableOfContents: false
---

The agent picks the tools itself. Say what must be true, rather than how to do it:

> Add shared lists. The owner invites members, who may edit the tasks but not the list. Check it as the owner, as a member and as a stranger.

> We go live tomorrow. Review who can read and change each table, and fix what is wrong in a new migration.

> Bob says that he cannot delete his note. Find out why.

`check` reads the catalog of Postgres: it sees a view that skips the policies, not a policy that compares the wrong column. Tests with `test_access` find those. Read the migrations yourself before they reach a server.

---
title: "Row level security"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/row-level-security/README.md"
prev: false
next: false
tableOfContents: false
description: "Choose who reads and writes each row: owners, members and administrators."
guideSteps: [{"title":"How a request is checked","slug":"how-a-request-is-checked","anchors":[]},{"title":"Keep rows to their owner","slug":"keep-rows-to-their-owner","anchors":[]},{"title":"Share a row","slug":"share-a-row","anchors":[]},{"title":"Give an administrator access","slug":"give-an-administrator-access","anchors":[]},{"title":"Require a second factor","slug":"require-a-second-factor","anchors":[]},{"title":"Try a policy in the SQL editor","slug":"try-a-policy-in-the-sql-editor","anchors":[]},{"title":"Avoid the usual traps","slug":"avoid-the-usual-traps","anchors":[]}]
---

The browser talks to your database's API directly, with a key that anyone can read in your application. Postgres itself decides which rows each person gets, with policies that you write in SQL.

This guide gives each person their own todos, shares some of them, and lets an administrator read them all. It works on the local stack of the CLI as on a server. Tested with Vite 8.4 and `@baseveo/baseveo-js` 0.7.

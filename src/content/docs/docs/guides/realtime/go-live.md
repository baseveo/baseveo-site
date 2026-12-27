---
title: "Go live"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/realtime/README.md"
prev: false
next: false
tableOfContents: false
---

- Push the migrations with `baseveo db push --remote`.
- A reverse proxy in front of the server must let WebSockets through, on `/realtime/v1/websocket`.
- In an application that keeps its session in a cookie, [the server gives the page a token](/docs/reference/realtime/server-rendered-pages/) for realtime.

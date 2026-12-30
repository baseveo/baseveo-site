---
title: "Run it"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/angular/README.md"
prev: false
next: false
tableOfContents: false
---

```bash
npm start
```

Open `http://localhost:4200`, sign up as Alice and add a todo. Reload the page: Alice is still signed in. In a private window, sign up as Bob: the list is empty. Then try the production build:

```bash
npm run build
npx serve --single dist/my-app/browser
```

`dist/my-app/browser` holds static files: any web server can publish them. Set the address and the `anon` key of your server in `src/environments/environment.ts` before you build for it.

- On the server, add the address of the application to [`CORS_ALLOWED_ORIGINS`](/docs/self-hosting/production/browsers/). If it asks new users to confirm their address, set `SITE_URL` to the page that shows this application: the link of the email opens it.
- Any script of the page can read `localStorage`. Load only scripts that you trust, or keep the session in a protected cookie with [server rendering](/docs/guides/server-rendering/).
- A sign-in or a sign-out reaches the other open tabs of the application within seconds. In a browser without `BroadcastChannel`, a tab notices when it next renews its access token, 15 minutes later at most.

Continue with the [JavaScript SDK](/docs/reference/js-sdk/): OAuth, password reset, files and realtime.

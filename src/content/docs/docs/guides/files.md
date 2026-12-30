---
title: "Files"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/files/README.md"
prev: false
next: false
tableOfContents: false
description: "Upload from the browser, keep files private, share them for a while or publish them."
guideSteps: [{"title":"Create the buckets","slug":"create-the-buckets","anchors":[]},{"title":"Write the policies","slug":"write-the-policies","anchors":[]},{"title":"Upload from the browser","slug":"upload-from-the-browser","anchors":[]},{"title":"Show a private file","slug":"show-a-private-file","anchors":[]},{"title":"Publish a picture","slug":"publish-a-picture","anchors":[]},{"title":"Go live","slug":"go-live","anchors":[]}]
---

Files live in buckets. Policies on the table `storage.objects` decide who reads and writes each one, as for the rows of your tables.

This guide keeps each person's attachments private, and publishes their picture. It works on the local stack of the CLI as on a server. Tested with Vite 8.4 and `@baseveo/baseveo-js` 0.6.

---
title: "Get the release"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/production/README.md"
prev: false
next: false
tableOfContents: false
guideExamples: [{"title":"Check out the release","language":"bash","code":"set -e\nread -r -p \"Baseveo release tag: \" version\ngit clone --branch \"$version\" --single-branch https://github.com/Baseveo/baseveo-infra.git || exit 1\ncd baseveo-infra || exit 1"},{"title":"Set up this shell","language":"bash","code":"export COMPOSE_FILE=compose/docker-compose.yml:compose/docker-compose.production.yml:compose/docker-compose.release.yml"}]
---

Use the Infra tag named in the [CLI release](https://github.com/Baseveo/baseveo-cli/releases). You need Git. The images are public: no registry login is needed. Run the following in Bash. Enter an actual version, including the leading `v`.

All server commands run from this directory. The production overlay supplies Caddy and the release overlay selects the published application images, including Studio. PostgreSQL builds from this checkout. Repeat this export in every new shell, including for backup and recovery.

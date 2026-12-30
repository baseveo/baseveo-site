---
title: "Run the released images on a server"
editUrl: "https://github.com/Baseveo/baseveo-infra/edit/main/README.md"
prev: false
next: false
tableOfContents: false
guideExamples: [{"title":"Run released images","language":"bash","code":"version=v0.17.0 # the tag you checked out\nsed -i '/^BASEVEO_VERSION=/d' compose/.env\necho \"BASEVEO_VERSION=$version\" >> compose/.env\nexport COMPOSE_FILE=compose/docker-compose.yml:compose/docker-compose.production.yml:compose/docker-compose.release.yml\ndocker compose config --quiet\ndocker compose pull --ignore-buildable\ndocker compose build postgres\ndocker compose up -d --no-build"}]
---

From an Infra checkout at the exact release tag, with `compose/.env` set as in the production guide, use the same Compose files for install, upgrades, backup and restore. `BASEVEO_VERSION` in `compose/.env` selects the images: set it to the tag you checked out, and do not export it, since an exported value wins over the file. Do not read it from the commit: two versions share one when nothing changed here between them, as v0.16.0 and v0.17.0 do. Export `COMPOSE_FILE` again in each shell. Example for Linux with Git and Docker Compose 2.24.4 or newer:

The last file replaces the seven application builds with images of the selected version. Only the PostgreSQL build context comes from this checkout. No sibling repositories are needed. The images are public: no registry login is needed. Verify the image digests against the release manifest. Check the overlays offline with `bash compose/check-release.sh` (Python 3 and Docker Compose), and the Caddy routes of each profile with `bash compose/check-caddy.sh` (Docker and jq).

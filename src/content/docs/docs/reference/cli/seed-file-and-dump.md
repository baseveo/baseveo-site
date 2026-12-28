---
title: "Seed file and dump"
editUrl: "https://github.com/Baseveo/baseveo-cli/edit/main/README.md"
prev: false
next: false
tableOfContents: false
---

`baseveo db reset` loads `baseveo/seed.sql` after the migrations, in one transaction: on an error, none of it is loaded, and the database keeps the migrations and any rows they created. It runs as `baseveo_api`, like the migrations, so it writes the project's tables but not the `auth` schema. `db push` does not load it: the rows would be added again on every push. A project without `seed.sql` (created by an older CLI) skips this step.

## Test users

List them under `seed.users` in `baseveo/config.yaml`. `email` is required:

```yaml
seed:
  users:
    - email: alice@example.test
      user_metadata: { name: Alice }
    - email: bruno@example.test
      app_metadata: { plan: pro }
```

`db reset` creates them through Auth, after the migrations and before `seed.sql`. They all sign in with `SEED_USERS_PASSWORD`, from `baseveo/.env`, which `start` and `status` show. `seed.sql` finds their IDs in the temporary table `seed_users (email, id)`, empty when the project has no test users. The addresses are in lower case there, as Auth keeps them:

```sql
INSERT INTO organizations (name) VALUES ('Acme');
INSERT INTO memberships (organization_id, user_id, role)
SELECT organizations.id, seed_users.id, 'owner'
FROM organizations, seed_users
WHERE organizations.name = 'Acme' AND seed_users.email = 'alice@example.test';
```

- Metadata have the limits of Auth, in JSON: 1 KiB for `user_metadata`, 512 bytes for `app_metadata` with the `provider` keys that Auth adds. An invalid entry stops every command before it does anything.
- When Auth refuses a user, `db reset` stops before `seed.sql` and gives the reason. Run it again once fixed: it starts from an empty database.
- The name `seed_users` is reserved when the project has test users: with a table of its own by that name, `db reset` stops before it creates them. Without `seed.users`, such a table is filled by `seed.sql` like any other.
- With the `auth` profile, the users are created, but `seed.sql` is not loaded.
- `db push` never creates them, on this machine or on a server.

## Dump

`baseveo db dump` runs `pg_dump` inside the stack's Postgres, as `baseveo_api`, so no Postgres client is needed. It exports all application schemas, including those outside the configured API schema. Repeat `--schema name` to select exact application schema names. Internal, system and extension-owned schemas are excluded, including `auth` and `storage`: users, their password hashes and file records stay out. By default it writes the schema, for example to turn tables made in Studio into a migration; `--data-only` writes the rows as `INSERT` statements, ready for `seed.sql`:

```bash
baseveo db dump -o baseveo/migrations/20261211100000_studio_tables.sql
baseveo db dump --data-only -o baseveo/seed.sql
```

Use `--file path` (or `--output path`, `-o path`) to replace a file with owner-only permissions on Unix. Without a file option, SQL goes to standard output. Review dumps before committing them. Application rows can contain personal data. A seed syntax error reports the line when PostgreSQL supplies a position.

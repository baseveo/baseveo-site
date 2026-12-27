---
title: "Write the policies"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/files/README.md"
prev: false
next: false
tableOfContents: false
---

Until a policy accepts them, nobody signed in can write a file, nor read one except by its public address.

```bash
baseveo migration new file_policies
```

```sql title="baseveo/migrations/<date>_file_policies.sql"
-- Attachments: each person has a folder named by their ID, for them alone.
CREATE POLICY own_attachments ON storage.objects TO authenticated
    USING (bucket_id = 'attachments' AND owner = baseveo.user_id())
    WITH CHECK (bucket_id = 'attachments' AND owner = baseveo.user_id()
        AND (storage.foldername(name))[1] = baseveo.user_id()::text);

-- Avatars: everyone reads them by their public address, each person writes their own.
CREATE POLICY own_avatar ON storage.objects TO authenticated
    USING (bucket_id = 'avatars' AND owner = baseveo.user_id())
    WITH CHECK (bucket_id = 'avatars' AND owner = baseveo.user_id()
        AND name = baseveo.user_id()::text);
```

```bash
baseveo db push
```

The service sets `owner` to whoever uploads: the application cannot choose it. The condition on the name keeps someone from taking a name in the folder of someone else. [More examples](/docs/reference/storage/granting-access-to-files/) are in the reference.

import { links } from './launch';

export const sdkSamples = [
  {
    id: 'database',
    icon: 'database',
    href: links.rest,
    code: `const { data, error } = await baseveo
  .from('tasks')
  .select();`,
  },
  {
    id: 'auth',
    icon: 'fingerprint',
    href: links.auth,
    code: `await baseveo.auth.signInWithOtp({ email });

baseveo.auth.onAuthStateChange(
  (event, session) => updateUI(session)
);`,
  },
  {
    id: 'realtime',
    icon: 'radio',
    href: links.realtime,
    code: `baseveo.realtime.subscribe(
  { table: 'tasks', event: 'INSERT' },
  { onChange: change => render(change.record) }
);`,
  },
  {
    id: 'storage',
    icon: 'folder-open',
    href: links.storage,
    code: `const photos = baseveo.storage.from('photos');

await photos.upload('alice/cat.jpg', file);
const { data } = await photos
  .createSignedUrl('alice/cat.jpg', 3600);`,
  },
  {
    id: 'ssr',
    icon: 'server',
    href: '/docs/guides/server-rendering/',
    code: 'npm install @baseveo/ssr @baseveo/baseveo-js zod',
  },
] as const;

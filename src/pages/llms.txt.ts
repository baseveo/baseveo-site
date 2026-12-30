/** The index of the documentation for language models: https://llmstxt.org. */
import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';

import { guides, guideFor } from '../docs/guides/catalog';

export const GET: APIRoute = async ({ site }) => {
  const pages = (await getCollection('docs')).filter(page => page.id !== 'docs');
  const address = (id: string) => new URL('/' + id + '/', site).href;
  const chapters = (path: string) => pages
    .filter(page => page.id.startsWith('docs/' + path + '/'))
    .map(page => `  - [${page.data.title}](${address(page.id)})`);
  const reference = pages.filter(page => page.id.startsWith('docs/reference/') && !guideFor(page.id))
    .map(page => `- [${page.id.slice('docs/reference/'.length)}](${address(page.id)}): ${page.data.title}`);
  return new Response([
    '# Baseveo',
    '',
    '> Open source backend on Postgres: authentication, a REST API generated from the schema, realtime, file storage and edge functions. Row level security decides every access.',
    '',
    'Baseveo is not compatible with the clients of Supabase. Use the SDK `@baseveo/baseveo-js`, and `baseveo.user_id()` in policies, not `auth.uid()`. In a project, `npx baseveo mcp` gives an agent these pages, the schema of the database and a way to test policies.',
    '',
    '## Guides',
    '',
    ...guides.flatMap(guide => [`- [${guide.title}](${address('docs/' + guide.path)}): ${guide.summary}`, ...chapters(guide.path)]),
    '',
    '## Reference',
    '',
    ...reference,
    '',
  ].join('\n'));
};

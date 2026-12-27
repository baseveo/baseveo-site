import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { guideFiles, writeGuideApp } from './guide-app.mjs';

const frameworks = {
  nextjs: 'app/page.tsx',
  nuxt: 'app/app.vue',
  sveltekit: 'src/routes/+page.server.ts',
  'tanstack-start': 'src/routes/index.tsx',
  react: 'src/App.tsx',
  vue: 'src/App.vue',
  angular: 'src/app/app.html',
  astro: 'src/pages/index.astro',
  solidjs: 'src/App.tsx',
  javascript: 'index.html',
};

test('a guide that shows a file twice is refused', () => {
  const block = '```ts title="a.ts"\nx\n```\n';

  assert.throws(() => guideFiles(block + block), /twice/);
});

for (const [name, page] of Object.entries(frameworks)) {
  test(`the ${name} guide becomes an application, without its example settings`, t => {
    const folder = mkdtempSync(join(tmpdir(), 'guide-'));
    t.after(() => rmSync(folder, { recursive: true }));
    writeFileSync(join(folder, 'package.json'), '{"scripts":{}}');

    writeGuideApp(name, folder);

    assert.match(readFileSync(join(folder, page), 'utf8'), /Todos|todos/);
    assert.throws(() => readFileSync(join(folder, '.env')), /ENOENT/);
    assert.throws(() => readFileSync(join(folder, '.env.local')), /ENOENT/);
    assert.throws(() => readFileSync(join(folder, 'src/environments/environment.development.ts')), /ENOENT/);
  });
}

test('the migrations of a guide are dated after those of the project, in its order', t => {
  const folder = mkdtempSync(join(tmpdir(), 'guide-'));
  t.after(() => rmSync(folder, { recursive: true }));
  mkdirSync(join(folder, 'baseveo/migrations'), { recursive: true });
  writeFileSync(join(folder, 'baseveo/migrations/29991231235958_todos.sql'), '');

  writeGuideApp('row-level-security', folder);

  assert.deepEqual(readdirSync(join(folder, 'baseveo/migrations')).slice(0, 3).map(name => name.replace(/^\d{14}_/, '')), ['todos.sql', 'index_todos.sql', 'share_todos.sql']);
  assert.throws(() => readFileSync(join(folder, '.env.server.local')), /ENOENT/);
});

test('the guides about features show the same client and the same settings', () => {
  const shown = new Map();
  for (const name of ['authentication', 'row-level-security', 'files', 'realtime']) {
    const files = guideFiles(readFileSync(new URL(`../src/docs/guides/${name}/README.md`, import.meta.url), 'utf8'));
    for (const [path, content] of files) assert.equal(shown.get(path) ?? content, content, path), shown.set(path, content);
  }
});

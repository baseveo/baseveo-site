// Checks in a real browser which language the home page and the not-found page show. Not run by CI:
//
//   pnpm build && pnpm astro preview
//   node scripts/check-languages.mjs http://localhost:4321 [path of Chromium]
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const [site, executablePath] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath });

async function visitor(locale, options = {}) {
  const context = await browser.newContext({ locale, ...options });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const open = async path => {
    await page.goto(site + path);
    await page.waitForLoadState();
  };
  const shows = async (language, path) => {
    await page.waitForURL(site + path);
    assert.equal(await page.locator('html').getAttribute('lang'), language);
    assert.deepEqual(errors, []);
  };
  return { context, page, open, shows };
}

for (const [locale, language, path] of [['fr-FR', 'fr', '/fr/'], ['en-US', 'en', '/'], ['de-DE', 'en', '/']]) {
  const { context, open, shows } = await visitor(locale);
  await open('/');
  await shows(language, path);
  await open('/#sdk');
  await shows(language, path + '#sdk');
  await context.close();
}
console.log('first visit, in French, English and German');

for (const [locale, from, picked, path] of [['fr-FR', '/fr/', 'en', '/'], ['en-US', '/', 'fr', '/fr/']]) {
  const { context, page, open, shows } = await visitor(locale);
  await open('/');
  await shows(from === '/' ? 'en' : 'fr', from);
  await page.locator('a.language').click();
  await shows(picked, path);
  const later = await context.newPage();
  await later.goto(site + '/');
  await later.waitForURL(site + path);
  await context.close();
}
console.log('the language picked with the switch stays');

{
  const { context, open, shows } = await visitor('en-US');
  await open('/fr/');
  await shows('fr', '/fr/');
  await context.close();
}
console.log('/fr/ opened directly stays in French');

{
  const { context, page, open, shows } = await visitor('fr-FR');
  await context.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
  });
  await open('/');
  await shows('fr', '/fr/');
  await page.locator('a.language').click();
  await shows('en', '/');
  await context.close();
}
console.log('the switch works when the browser stores nothing');

{
  const { context, page, open, shows } = await visitor('fr-FR', { javaScriptEnabled: false });
  await open('/');
  await shows('en', '/');
  await page.locator('a.language').click();
  await shows('fr', '/fr/');
  await context.close();
}
console.log('without JavaScript, English first and a switch that works');

for (const [locale, path, language, title] of [
  ['fr-FR', '/missing/', 'fr', 'Cette page n’existe pas.'],
  ['en-US', '/missing/', 'en', 'This page does not exist.'],
  ['en-US', '/fr/missing/', 'fr', 'Cette page n’existe pas.'],
]) {
  const { context, page, open, shows } = await visitor(locale);
  await open(path);
  await shows(language, path);
  assert.deepEqual(await page.locator('h1:visible').allTextContents(), [title]);
  await context.close();
}
console.log('not-found page');
await browser.close();

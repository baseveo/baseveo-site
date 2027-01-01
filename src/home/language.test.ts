import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chooseLanguage } from './language.ts';

test('a browser in French gets French, every other one English', () => {
  for (const browser of ['fr', 'fr-FR', 'fr-CA', 'FR-be']) assert.equal(chooseLanguage(null, browser), 'fr', browser);
  for (const browser of ['en-US', 'de-DE', 'es', 'frr', 'fy', '', undefined]) assert.equal(chooseLanguage(null, browser), 'en', browser);
});

test('the language picked with the switch wins over the browser', () => {
  assert.equal(chooseLanguage('en', 'fr-FR'), 'en');
  assert.equal(chooseLanguage('fr', 'en-US'), 'fr');
});

test('an unknown stored value is ignored', () => {
  assert.equal(chooseLanguage('xx', 'fr-FR'), 'fr');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { sectionLinks } from './links.ts';

const link = sectionLinks('baseveo-cli', ['profiles', 'seeds'], [['seeds', 'Loads it.\n\n## Test users\n\nCreates them.']]);

test('a section with a page of its own is linked there', () => {
  assert.equal(link('a [profile](#profiles)'), 'a [profile](../profiles/)');
});

test('a subsection is linked on the page of its section', () => {
  assert.equal(link('the [users](#test-users)'), 'the [users](../seeds/#test-users)');
});

test('a section that the site does not publish is linked in the README', () => {
  assert.equal(link('[Backups](#backups)'), '[Backups](https://github.com/Baseveo/baseveo-cli#backups)');
});

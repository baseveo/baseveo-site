import assert from 'node:assert/strict';
import { test } from 'node:test';
import { publishers } from './publisher.ts';

test('the legal notice names every publisher, with an address and a phone number', () => {
  for (const publisher of publishers) {
    for (const [field, value] of Object.entries(publisher)) {
      assert.ok(value.trim(), `${field} of ${publisher.name || 'the second publisher'} is missing in src/legal/publisher.ts`);
    }
  }
});

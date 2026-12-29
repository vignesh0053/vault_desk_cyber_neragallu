const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member } = require('./fixture');

test('Malformed JSON and oversized requests return client errors without account changes', async () => {
  const before = await api('GET', '/me', undefined, member);
  const malformed = await api('PATCH', '/me', undefined, member, '{"displayName":');
  assert.equal(malformed.status, 400);
  assert.deepEqual(malformed.body, { error: 'Malformed JSON body' });
  const error = console.error;
  let large;
  try {
    console.error = () => {};
    large = await api('PATCH', '/me', { displayName: 'x'.repeat(52000) }, member);
  } finally {
    console.error = error;
  }
  assert.equal(large.status, 413);
  assert.deepEqual((await api('GET', '/me', undefined, member)).body, before.body);
});

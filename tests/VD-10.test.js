const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member, admin } = require('./fixture');

test('VD-10 Restrict CSV to administrators', async () => {
  assert.equal((await api('GET', '/users/export')).status, 401);
  assert.equal((await api('GET', '/users/export', undefined, member)).status, 403);
  const csv = await api('GET', '/users/export', undefined, admin);
  assert.equal(csv.status, 200);
  assert.equal(csv.body.split('\n').length, 3);
});

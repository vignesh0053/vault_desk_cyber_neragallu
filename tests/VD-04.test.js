const { test } = require('node:test');
const assert = require('node:assert/strict');
const { store, api, member, password, security } = require('./fixture');

test('VD-04 Reject duplicate canonical usernames', async () => {
  const body = { username: member.username.toUpperCase(), password: 'different-test-password' };
  assert.equal((await api('POST', '/auth/register', body)).status, 409);
  assert.equal(store.count(), 2);
  assert.ok(security.verifyPassword(password, store.findById(member.id)));
});

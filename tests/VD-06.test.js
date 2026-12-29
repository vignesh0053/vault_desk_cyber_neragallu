const { test } = require('node:test');
const assert = require('node:assert/strict');
const { store, api, member, password, security } = require('./fixture');

test('VD-06 Enforce reset expiration', async () => {
  const user = store.findById(member.id);
  const body = { username: user.username, token: user.resetToken, newPassword: 'replacement-test-password' };
  for (const expiry of [Date.now() - 1000, undefined, 'invalid', null]) {
    user.resetExpires = expiry;
    assert.equal((await api('POST', '/auth/reset', body)).status, 400);
  }
  assert.ok(security.verifyPassword(password, user));
});

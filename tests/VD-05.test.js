const { test } = require('node:test');
const assert = require('node:assert/strict');
const { store, api, member, password, security } = require('./fixture');

test('VD-05 Require an exact nonempty reset credential', async () => {
  const user = store.findById(member.id);
  for (const token of [user.resetToken.slice(0, 8), '', undefined, [user.resetToken]]) {
    const body = { username: user.username, token, newPassword: 'replacement-test-password' };
    assert.equal((await api('POST', '/auth/reset', body)).status, 400);
  }
  assert.ok(security.verifyPassword(password, user));
});

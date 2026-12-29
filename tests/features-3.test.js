const { test } = require('node:test');
const assert = require('node:assert/strict');
const { store, api, member, password } = require('./fixture');

test('Forgot and reset issue a single-use credential and change the password', async () => {
  const { username } = member;
  const user = store.findById(member.id);
  user.resetToken = null;
  const log = console.log;
  try {
    console.log = () => {}; // Suppress simulated delivery of the synthetic credential.
    const reply = await api('POST', '/auth/forgot', { username });
    assert.equal(reply.status, 200);
    assert.deepEqual(reply.body, (await api('POST', '/auth/forgot', { username: 'absent' })).body);
  } finally {
    console.log = log;
  }
  assert.ok(user.resetToken && user.resetExpires > Date.now());
  const body = { username, token: user.resetToken, newPassword: 'replacement-test-password' };
  const reset = () => api('POST', '/auth/reset', body);
  assert.equal((await reset()).status, 200);
  assert.equal((await reset()).status, 400);
  assert.equal((await api('POST', '/auth/login', { username, password })).status, 401);
  assert.equal((await api('POST', '/auth/login', { username, password: body.newPassword })).status, 200);
});

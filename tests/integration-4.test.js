const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member, admin, password, store } = require('./fixture');

test('Rejected reset and duplicate signup preserve an active recovery and account state', async () => {
  const { username } = member;
  const user = store.findById(member.id);
  const token = user.resetToken;
  const reset = newPassword => api('POST', '/auth/reset', { username, token, newPassword });
  assert.equal((await reset('short')).status, 400);
  assert.equal((await api('POST', '/auth/register', { username, password })).status, 409);
  assert.equal((await api('PUT', '/me/preferences', { panel: { compact: true } }, member)).status, 200);
  assert.equal((await api('PUT', '/me/preferences', { panel: { size: 2 } }, member)).status, 200);
  assert.equal((await reset('new-test-password')).status, 200);
  assert.equal((await api('GET', '/me', undefined, member)).status, 401);
  const login = await api('POST', '/auth/login', { username, password: 'new-test-password' });
  assert.equal(login.status, 200);
  const fresh = login.body.token;
  assert.deepEqual((await api('GET', '/me', undefined, fresh)).body.user.prefs,
    { panel: { compact: true, size: 2 } });
  assert.deepEqual((await api('GET', '/me', undefined, admin)).body.user.prefs, {});
  assert.equal((await api('GET', '/admin/secrets', undefined, fresh)).status, 403);
});

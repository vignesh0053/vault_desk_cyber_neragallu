const { test } = require('node:test');
const assert = require('node:assert/strict');
const { store, api, admin, password, security } = require('./fixture');

test('Session across registration, profile, preferences, role changes and reset', async () => {
  const username = 'abc';
  const signup = await api('POST', '/auth/register', { username, password: password.slice(0, 8) });
  assert.equal(signup.status, 201);
  const { token, user } = signup.body;
  const get = path => api('GET', path, undefined, token);
  assert.equal((await get('/me')).body.user.username, username);
  const profile = { displayName: '  Example  ', email: null };
  assert.equal((await api('PATCH', '/me', profile, token)).status, 200);
  for (const theme of ['light', 'dark', 'system']) {
    const prefs = { theme, digest: theme === 'dark' };
    assert.equal((await api('PUT', '/me/preferences', prefs, token)).status, 200);
    assert.deepEqual((await get('/me')).body.user.prefs, prefs);
  }
  const entry = (await get('/directory')).body.people.find(p => p.username === username);
  assert.equal(entry.displayName, 'Example');
  assert.equal(entry.role, 'user');
  const path = '/users/' + user.id + '/role';
  for (const role of ['admin', 'auditor', 'user']) {
    assert.equal((await api('POST', path, { role }, admin)).status, 200);
    assert.equal((await get('/admin/stats')).status, role === 'admin' ? 200 : 403);
    assert.equal((await get('/me')).body.user.role, role);
  }
  const record = store.findByUsername(username);
  record.resetToken = security.newResetToken();
  record.resetExpires = Date.now() + 60000;
  const newPassword = password.repeat(4).slice(0, 128);
  assert.equal((await api('POST', '/auth/reset', { username, token: record.resetToken, newPassword })).status, 200);
  const login = await api('POST', '/auth/login', { username, password: newPassword });
  assert.equal(login.status, 200);
  const me = (await api('GET', '/me', undefined, login.body.token)).body.user;
  assert.equal(me.displayName, 'Example');
  assert.deepEqual(me.prefs, { theme: 'system', digest: false });
});

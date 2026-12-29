const { test } = require('node:test');
const assert = require('node:assert/strict');
const { store, api, member, admin, password } = require('./fixture');

test('Malformed input and failed edits preserve state', async () => {
  for (const username of ['ab', 'a'.repeat(25), null, []]) {
    assert.equal((await api('POST', '/auth/register', { username, password })).status, 400);
  }
  for (const length of [7, 129]) {
    assert.equal((await api('POST', '/auth/register', { username: 'sample', password: 'x'.repeat(length) })).status, 400);
  }
  assert.equal((await api('GET', '/me', undefined, 'malformed')).status, 401);
  for (const changes of [{ displayName: '  ' }, { email: 'invalid' }]) {
    assert.equal((await api('PATCH', '/me', changes, member)).status, 400);
  }
  assert.equal((await api('GET', '/me', undefined, member)).body.user.displayName, member.displayName);
  const change = (actor, id, role) => api('POST', '/users/' + id + '/role', { role }, actor);
  assert.equal((await change(admin, admin.id, 'user')).status, 400);
  assert.equal((await change(admin, member.id, 'invalid')).status, 400);
  assert.equal((await change(admin, 999, 'user')).status, 404);
  assert.equal((await change(member, admin.id, 'user')).status, 403);
  assert.equal(store.count(), 2);
});

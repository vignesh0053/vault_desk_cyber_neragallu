const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member, admin, store, security } = require('./fixture');

test('Explicit demotion revokes historical administrator access on active sessions', async () => {
  const legacy = store.findById(member.id);
  legacy.isAdmin = true;
  legacy.role = 'admin';
  const session = security.signToken(legacy);
  const stats = () => api('GET', '/admin/stats', undefined, session);
  assert.equal((await stats()).status, 200);
  const change = role => api('POST', '/users/' + legacy.id + '/role', { role }, admin);
  assert.equal((await change('auditor')).status, 200);
  assert.equal((await stats()).status, 403);
  assert.equal((await change('admin')).status, 200);
  assert.equal((await stats()).status, 200);
  assert.equal((await change('user')).status, 200);
  assert.equal((await stats()).status, 403);
});

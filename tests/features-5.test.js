const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member, admin } = require('./fixture');

test('Admin statistics, secrets, user management and access boundaries', async () => {
  for (const path of ['/admin/stats', '/admin/secrets', '/users']) {
    assert.equal((await api('GET', path)).status, 401);
    assert.equal((await api('GET', path, undefined, member)).status, 403);
    assert.equal((await api('GET', path, undefined, admin)).status, 200);
  }
  assert.equal((await api('GET', '/admin/stats', undefined, admin)).body.totalUsers, 2);
  assert.ok((await api('GET', '/admin/secrets', undefined, admin)).body.secrets.length > 0);
  assert.equal((await api('GET', '/directory')).status, 401);
  const path = '/users/' + member.id + '/role';
  assert.equal((await api('POST', path, { role: 'auditor' }, member)).status, 403);
  assert.equal((await api('POST', path, { role: 'auditor' }, admin)).status, 200);
  assert.equal((await api('GET', '/users/export', undefined, member)).status, 403);
});

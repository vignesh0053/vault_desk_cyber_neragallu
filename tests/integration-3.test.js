const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member, admin } = require('./fixture');

test('Public health metadata and authorized CSV remain usable', async () => {
  const { body } = await api('GET', '/status');
  assert.equal(body.users, 2);
  assert.equal(typeof body.build.version, 'string');
  assert.equal(typeof body.build.startedAt, 'string');
  const result = await api('GET', '/users/export', undefined, admin);
  assert.equal(result.status, 200);
  assert.ok(result.body.includes('"' + member.username + '"'));
  assert.ok(result.body.includes('"' + admin.username + '"'));
});

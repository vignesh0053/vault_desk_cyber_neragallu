const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member } = require('./fixture');

test('VD-01 login requires a supplied credential', async () => {
  const reply = await api('POST', '/auth/login', { username: member.username });
  assert.equal(reply.status, 401);
  assert.ok(!reply.body.token);
});

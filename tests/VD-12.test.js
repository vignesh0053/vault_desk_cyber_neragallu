const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member, password } = require('./fixture');

test('VD-12 Use identical login failure responses', async () => {
  const attempt = username => api('POST', '/auth/login', { username, password: 'incorrect-password' });
  const known = await attempt(member.username);
  const unknown = await attempt('absent');
  assert.equal(known.status, 401);
  assert.equal(unknown.status, 401);
  assert.deepEqual(unknown.body, known.body);
});

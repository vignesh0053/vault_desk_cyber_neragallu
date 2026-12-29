const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member } = require('./fixture');

test('Profile input types and nullable email are enforced without partial updates', async () => {
  const update = body => api('PATCH', '/me', body, member);
  for (const email of [['test@example.invalid'], {}, true, 42]) {
    assert.equal((await update({ displayName: 'Other', email })).status, 400);
  }
  for (const displayName of [null, false, ['Example'], {}]) {
    assert.equal((await update({ displayName })).status, 400);
  }
  const saved = (await update({ email: null })).body.user;
  assert.equal(saved.displayName, member.displayName);
  assert.equal(saved.email, null);
});

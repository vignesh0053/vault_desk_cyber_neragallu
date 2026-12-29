const { test } = require('node:test');
const assert = require('node:assert/strict');
const { store, api, password } = require('./fixture');

test('Registration creates a unique ordinary account and rejects invalid input', async () => {
  const register = body => api('POST', '/auth/register', body);
  const body = { username: 'NewMember', password };
  assert.equal((await register({ ...body, password: 'short' })).status, 400);
  const result = await register(body);
  assert.equal(result.status, 201);
  assert.equal(result.body.user.role, 'user');
  assert.equal(result.body.user.username, 'newmember');
  assert.equal(store.findById(result.body.user.id).username, 'newmember');
  assert.equal((await register({ ...body, username: 'newmember' })).status, 409);
  assert.equal((await api('POST', '/auth/login', body)).status, 200);
});

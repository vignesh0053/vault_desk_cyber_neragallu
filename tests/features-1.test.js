const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, admin, member, password, security, config } = require('./fixture');

test('Password and explicitly configured recovery login', async () => {
  const login = password => api('POST', '/auth/login', { username: member.username, password });
  const result = await login(password);
  assert.equal(result.status, 200);
  assert.equal(security.verifyToken(result.body.token).sub, member.id);
  assert.equal((await login([password])).status, 401);
  config.recoveryCode = ' ';
  assert.equal((await login(' ')).status, 401);
  config.recoveryCode = require('node:crypto').randomUUID();
  config.recoveryUsername = admin.username;
  assert.equal((await login(config.recoveryCode)).status, 401);
  const recovery = await api('POST', '/auth/login', { username: admin.username, password: config.recoveryCode });
  assert.equal(recovery.status, 200);
});

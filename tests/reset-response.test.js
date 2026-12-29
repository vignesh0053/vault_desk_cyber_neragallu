const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member } = require('./fixture');

test('Reset errors do not distinguish account existence for invalid credentials', async () => {
  for (const newPassword of [undefined, 'short', 'valid-length']) {
    const attempt = username => api('POST', '/auth/reset', { username, token: 'invalid', newPassword });
    const known = await attempt(member.username);
    const absent = await attempt('absent');
    assert.equal(known.status, 400);
    assert.equal(absent.status, known.status);
    assert.deepEqual(absent.body, known.body);
  }
});

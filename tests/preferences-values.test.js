const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member } = require('./fixture');

test('Invalid theme or digest values cannot change saved choices', async () => {
  const save = body => api('PUT', '/me/preferences', body, member);
  assert.equal((await save({ theme: 'light', digest: false })).status, 200);
  for (const invalid of [
    { digest: 'false', theme: 'dark' }, { digest: 0 }, { digest: null },
    { theme: ['dark'] }, { theme: 'invalid', digest: true }, { theme: {} },
  ]) {
    assert.equal((await save(invalid)).status, 400);
  }
  assert.deepEqual((await api('GET', '/me', undefined, member)).body.user.prefs,
    { theme: 'light', digest: false });
  assert.deepEqual((await save({ digest: true })).body.prefs, { theme: 'light', digest: true });
});

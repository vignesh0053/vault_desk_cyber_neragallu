const { test } = require('node:test');
const assert = require('node:assert/strict');
const { store, api, member, admin } = require('./fixture');

test('VD-07 Limit profile edits to display name and email', async () => {
  for (const field of ['role', 'isAdmin', 'prefs', 'id']) {
    const changes = { displayName: 'Changed', [field]: true };
    assert.equal((await api('PATCH', '/me', changes, member)).status, 400);
  }
  assert.equal(store.findById(member.id).displayName, member.displayName);
  assert.equal((await api('GET', '/admin/stats', undefined, member)).status, 403);
});

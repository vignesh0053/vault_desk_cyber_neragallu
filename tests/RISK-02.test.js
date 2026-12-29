const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, admin, member, store } = require('./fixture');

test('RISK-02 administrative attachment contains only intended CSV fields', async () => {
  const record = store.findById(member.id);
  record.displayName = 'Example, "Staff"';
  const csv = await api('GET', '/users/export', undefined, admin);
  assert.equal(csv.status, 200);
  assert.match(csv.type, /^text\/csv/);
  assert.equal(csv.disposition, 'attachment; filename="vaultdesk-users.csv"');
  const [header, row] = csv.body.split('\n');
  assert.equal(header, '"id","username","displayName","email","role"');
  assert.ok(row === '"1","member","Example, ""Staff""","","user"');
  for (const value of [record.salt, record.hash, record.resetToken]) {
    assert.ok(!csv.body.includes(value));
  }
  assert.equal((await api('GET', '/users/export')).status, 401);
  assert.equal((await api('GET', '/users/export', undefined, member)).status, 403);
});

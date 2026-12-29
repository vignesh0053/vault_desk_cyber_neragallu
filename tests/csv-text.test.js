const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member, admin } = require('./fixture');

test('CSV treats formula-leading user values as text while preserving ordinary values', async () => {
  for (const value of ['=1+1', '+1', '-1', '@name', 'ordinary-name']) {
    const email = value + '@example.invalid';
    const changes = { displayName: value, email: 'staff@example.invalid' };
    if (!value.startsWith('@')) changes.email = email;
    assert.equal((await api('PATCH', '/me', changes, member)).status, 200);
    const csv = await api('GET', '/users/export', undefined, admin);
    assert.equal(csv.status, 200);
    const row = csv.body.split('\n')[1];
    const prefix = value === 'ordinary-name' ? '' : "'";
    assert.ok(row.includes('"' + prefix + value + '"'));
    if (changes.email === email) assert.ok(row.includes('"' + prefix + email + '"'));
    assert.equal((await api('GET', '/me', undefined, member)).body.user.displayName, value);
  }
});

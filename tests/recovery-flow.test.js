const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member, admin, store } = require('./fixture');

test('Recovery simulation rotates codes and keeps them out of public replies', async () => {
  const user = store.findById(member.id);
  const { username } = member;
  let delivered = false;
  const log = console.log;
  const request = name => api('POST', '/auth/forgot', { username: name });
  try {
    console.log = line => { delivered = Boolean(user.resetToken && line.includes(user.resetToken)); };
    const first = await request(username);
    const previous = user.resetToken;
    assert.ok(delivered);
    delivered = false;
    const second = await request(username);
    assert.ok(delivered);
    assert.equal(first.status, 200);
    assert.deepEqual(first.body, second.body);
    assert.deepEqual(first.body, (await request('absent')).body);
    assert.ok(!JSON.stringify(second.body).includes(user.resetToken));
    assert.ok(previous !== user.resetToken);
    const reset = (name, token) => api('POST', '/auth/reset',
      { username: name, token, newPassword: 'updated-test-password' });
    assert.equal((await reset(username, previous)).status, 400);
    assert.equal((await reset(admin.username, user.resetToken)).status, 400);
    assert.equal((await reset(username, user.resetToken)).status, 200);
  } finally {
    console.log = log;
  }
});

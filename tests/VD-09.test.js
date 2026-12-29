const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member } = require('./fixture');

test('VD-09 Return only directory fields', async () => {
  const reply = await api('GET', '/directory', undefined, member);
  assert.equal(reply.status, 200);
  assert.equal(reply.body.people.length, 2);
  for (const person of reply.body.people) {
    assert.deepEqual(Object.keys(person).sort(), ['displayName', 'id', 'lastSeen', 'role', 'username']);
  }
});

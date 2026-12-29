const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api } = require('./fixture');

test('VD-11 Limit public status metadata', async () => {
  const reply = await api('GET', '/status');
  assert.equal(reply.status, 200);
  assert.equal(reply.body.status, 'ok');
  assert.deepEqual(Object.keys(reply.body.build).sort(), ['appName', 'startedAt', 'version']);
});

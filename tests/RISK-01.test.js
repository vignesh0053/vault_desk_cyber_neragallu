const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

function startup(secret) {
  if (secret === undefined) delete process.env.TOKEN_SECRET;
  else process.env.TOKEN_SECRET = secret;
  for (const name of ['../src/security', '../src/config']) delete require.cache[require.resolve(name)];
  return require('../src/security');
}

test('RISK-01 independent default signing keys and stable configured keys', () => {
  const account = { id: 1, role: 'user' };
  const initial = startup();
  const token = initial.signToken(account);
  assert.equal(initial.verifyToken(token).sub, account.id);
  assert.throws(() => startup().verifyToken(token));
  assert.throws(() => startup(' ').verifyToken(startup(' ').signToken(account)));
  const key = randomUUID();
  const configured = startup(key).signToken(account);
  assert.equal(startup(key).verifyToken(configured).sub, account.id);
  assert.throws(() => startup(randomUUID()).verifyToken(configured));
});

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { member, security } = require('./fixture');

test('VD-02 Reject unsupported token algorithms and invalid signatures', async () => {
  const token = security.signToken(member);
  const [header, payload, signature] = token.split('.');
  const unknown = Buffer.from(JSON.stringify({ alg: 'unsupported' })).toString('base64url');
  assert.throws(() => security.verifyToken([unknown, payload, signature].join('.')));
  assert.throws(() => security.verifyToken([header, payload, 'invalid'].join('.')));
  assert.equal(security.verifyToken(token).sub, member.id);
});

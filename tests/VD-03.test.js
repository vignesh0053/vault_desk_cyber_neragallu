const { test } = require('node:test');
const assert = require('node:assert/strict');
const { member, security, config } = require('./fixture');

test('VD-03 Require a future integer expiry', async () => {
  const { createHmac } = require('node:crypto');
  const [header] = security.signToken(member).split('.');
  const now = Math.floor(Date.now() / 1000);
  for (const exp of [undefined, null, 0, 'invalid', now, now - 1, now + 1.5]) {
    const claims = Buffer.from(JSON.stringify({ sub: member.id, exp })).toString('base64url');
    const input = [header, claims].join('.');
    const mac = createHmac('sha256', config.tokenSecret).update(input).digest('base64url');
    assert.throws(() => security.verifyToken([input, mac].join('.')), /expired/i);
  }
});

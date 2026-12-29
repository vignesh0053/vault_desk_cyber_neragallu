const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, member } = require('./fixture');

test('Profile, preferences and directory retain legitimate updates', async () => {
  const profile = { displayName: 'Updated', email: 'test@example.invalid' };
  const prefs = { theme: 'dark', digest: true };
  assert.equal((await api('PATCH', '/me', profile, member)).status, 200);
  assert.equal((await api('PATCH', '/me', { email: 'bad' }, member)).status, 400);
  assert.equal((await api('PUT', '/me/preferences', prefs, member)).status, 200);
  assert.equal((await api('PUT', '/me/preferences', [], member)).status, 400);
  const { user } = (await api('GET', '/me', undefined, member)).body;
  assert.deepEqual(user.prefs, prefs);
  assert.equal(user.email, profile.email);
  const { people } = (await api('GET', '/directory', undefined, member)).body;
  assert.equal(people.find(p => p.id === member.id).displayName, profile.displayName);
});

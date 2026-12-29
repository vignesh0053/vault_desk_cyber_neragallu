const { test } = require('node:test');
const assert = require('node:assert/strict');

test('VD-08 Keep recursive preferences isolated', async () => {
  const { deepMerge } = require('../src/merge');
  const defaults = { panel: { color: 'blue' } };
  const target = Object.create(defaults);
  deepMerge(target, { panel: { color: 'green' } });
  assert.equal(defaults.panel.color, 'blue');
  assert.equal(target.panel.color, 'green');
  for (const key of ['__proto__', 'constructor', 'prototype']) {
    deepMerge(target, { panel: { [key]: { marker: true } } });
    assert.equal(Object.hasOwn(target.panel, key), false);
    assert.equal(target.panel.marker, undefined);
  }
});

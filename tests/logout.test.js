const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('Sign out clears forms, session storage and account panels', () => {
  const nodes = new Map();
  const select = key => {
    if (!nodes.has(key)) nodes.set(key, {
      textContent:'private', classList:{toggle(){}},
      addEventListener(name, fn) { this[name] = fn; },
      replaceChildren() { this.textContent = ''; },
      reset() { this.cleared = true; },
    });
    return nodes.get(key);
  };
  global.document = {querySelector:select, querySelectorAll:()=>[]};
  let removed;
  global.sessionStorage = {getItem:()=>null, removeItem:key=>{removed=key;}};
  require('../public/app');
  select('#logout').click();
  assert.equal(removed,'vd_token');
  for (const key of ['#login','#profile','#prefs','#reset-form','#register','#forgot']) assert.ok(select(key).cleared);
  for (const key of ['#stats','#secrets','#directory','#whoami']) assert.equal(select(key).textContent,'');
  assert.equal(select('#app').hidden,true);
});

test('Hidden controls stay hidden despite flex layout', () => {
  const css = fs.readFileSync(require.resolve('../public/style.css'),'utf8');
  assert.match(css,/\[hidden\]\s*\{\s*display:\s*none\s*!important/);
});

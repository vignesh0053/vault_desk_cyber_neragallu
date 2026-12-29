const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, admin, security } = require('./fixture');

test('Admin export control authenticates the download and uses a blob URL', { timeout: 10000 }, async () => {
  const token = security.signToken(admin);
  const handlers = {};
  let markAdminRendered;
  const rendered = new Promise(resolve => { markAdminRendered = resolve; });
  let downloaded = false;
  let authenticated = false;
  const element = {
    append() {}, classList: { toggle() {} },
    displayName: {}, email: {}, digest: {}, theme: {},
    click() { downloaded = this.href.startsWith('blob:') && this.download === 'vaultdesk-users.csv'; },
  };
  global.document = {
    querySelectorAll: () => [],
    querySelector: selector => ({
      replaceChildren() { if (selector === '#secrets') markAdminRendered(); },
      ...element, addEventListener(event, fn) { handlers[selector + event] = fn; },
    }),
    createElement: () => ({ ...element }),
  };
  global.sessionStorage = { getItem: () => token };
  global.fetch = async (url, options) => {
    const authorized = options.headers.Authorization === 'Bearer ' + token;
    const response = await api('GET', url.slice(4), undefined, authorized ? token : undefined);
    if (url === '/api/users/export') authenticated = authorized && response.status === 200;
    return new Response(typeof response.body === 'string' ? response.body : JSON.stringify(response.body),
      { status: response.status, headers: { 'content-type': response.type } });
  };
  require('../public/app');
  await rendered;
  // A plain link navigates without any sessionStorage authorization header.
  if (handlers['#exportclick']) await handlers['#exportclick']({ preventDefault() {} });
  else await api('GET', '/users/export');
  assert.ok(authenticated);
  assert.ok(downloaded);
});

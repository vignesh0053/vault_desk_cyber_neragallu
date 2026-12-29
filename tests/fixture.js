// Keep TCP requests independent of the browser fetch mock.
const transportFetch = global.fetch;
const { beforeEach, afterEach } = require('node:test');
const { randomUUID } = require('node:crypto');
const http = require('node:http');
const { Duplex } = require('node:stream');
const { once } = require('node:events');

process.env.TOKEN_SECRET = randomUUID();
delete process.env.VAULT_RECOVERY_CODE;
delete process.env.AUTH_RATE_LIMIT_MAX;
delete process.env.AUTH_RATE_LIMIT_WINDOW_MS;
delete process.env.USERS_FILE;
const app = require('./load-app')();
const config = require('../src/config');
const security = require('../src/security');
const store = require('../src/store');
const password = randomUUID();
const member = { id: store.nextId(), username: 'member', role: 'user', displayName: 'Member' };
const admin = { id: store.nextId(), username: 'manager', role: 'admin', displayName: 'Manager' };
const credentials = security.hashPassword(password);
let server;

beforeEach(async () => {
  config.recoveryCode = undefined;
  store.users.clear();
  for (const user of [member, admin]) {
    store.users.set(user.username, {
      ...user, ...credentials, prefs: {}, email: null,
      resetToken: security.newResetToken(), resetExpires: Date.now() + 60000,
    });
  }
  server = http.createServer(app);
  if (process.env.VD_LOOPBACK === '1') {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
  }
});
afterEach(async () => {
  if (server.listening) {
    server.close();
    server.closeAllConnections();
    await once(server, 'close');
  }
});

async function api(method, path, data, actor, rawBody) {
  const headers = { 'content-type': 'application/json' };
  if (actor) headers.authorization = 'Bearer ' + (typeof actor === 'string' ? actor : security.signToken(actor));
  const body = rawBody ?? JSON.stringify(data);
  const url = '/api' + path;
  if (server.listening) {
    const response = await transportFetch('http://127.0.0.1:' + server.address().port + url, { method, headers, body });
    return { type: response.headers.get('content-type'), disposition: response.headers.get('content-disposition'), status: response.status, body: await decode(response.headers.get('content-type'), await response.text()) };
  }

  // Exercise Express and its JSON parser without binding a sandboxed TCP port.
  const socket = new Duplex({ read() {}, write(chunk, encoding, done) { done(); } });
  const req = new http.IncomingMessage(socket);
  headers['content-length'] = String(Buffer.byteLength(body || ''));
  Object.assign(req, { method, url, headers });
  if (body) req.push(Buffer.from(body));
  req.push(null);
  const res = new http.ServerResponse(req);
  res.assignSocket(socket);
  let output = '';
  const end = res.end;
  res.end = function (chunk, ...rest) {
    output = String(chunk || '');
    return end.call(this, chunk, ...rest);
  };
  const finished = once(res, 'finish');
  server.emit('request', req, res);
  await finished;
  socket.destroy();
  return { type: res.getHeader('content-type'), disposition: res.getHeader('content-disposition'), status: res.statusCode, body: decode(res.getHeader('content-type'), output) };
}

function decode(type, text) {
  return type?.includes('json') ? JSON.parse(text) : text;
}

module.exports = { api, member, admin, password, security, config, store };

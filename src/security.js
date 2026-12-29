const crypto = require('crypto');
const config = require('./config');

const b64url = (input) => Buffer.from(input).toString('base64url');
const fromB64url = (input) => JSON.parse(Buffer.from(input, 'base64url').toString('utf8'));

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password ?? ''), salt, 32).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, user) {
  const { hash } = hashPassword(password, user.salt);
  return safeEqual(hash, user.hash);
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function hmac(data) {
  return crypto.createHmac('sha256', config.tokenSecret).update(data).digest('base64url');
}

function signToken(user) {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'VDT' }));
  const now = Math.floor(Date.now() / 1000);
  const payload = b64url(JSON.stringify({ sub: user.id, ver: user.authVersion ?? 0, role: user.role, iat: now, exp: now + config.tokenTtlSeconds }));
  return `${header}.${payload}.${hmac(`${header}.${payload}`)}`;
}

function verifyToken(token) {
  const parts = String(token).split('.');
  if (parts.length !== 3) throw new Error('Malformed token');
  const [rawHeader, rawPayload, signature] = parts;
  const header = fromB64url(rawHeader);
  if (header.alg !== 'HS256') throw new Error('Unsupported algorithm');
  const expected = hmac(`${rawHeader}.${rawPayload}`);
  if (!safeEqual(expected, signature)) throw new Error('Bad signature');

  const payload = fromB64url(rawPayload);

  if (!Number.isSafeInteger(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000)) throw new Error('Token expired');
  return payload;
}

function newResetToken() {
  return crypto.randomBytes(24).toString('hex');
}

module.exports = { hashPassword, verifyPassword, safeEqual, signToken, verifyToken, newResetToken };

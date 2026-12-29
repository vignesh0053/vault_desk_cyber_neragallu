const config = require('./config');
const store = require('./store');
const { verifyToken } = require('./security');

const authAttempts = new Map();

function attachUser(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return next();
  try {
    const payload = verifyToken(header.slice(7));
    const user = store.findById(payload.sub);
    const currentVersion = user && Number.isInteger(user.authVersion) ? user.authVersion : 0;
    req.user = user && payload.ver === currentVersion ? user : null;
  } catch {
    req.user = null;
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Sign in required' });
  next();
}

function isAdmin(user) {
  if (!user || typeof user !== 'object') return false;
  // `isAdmin` is the flag used by accounts migrated from VaultDesk 1.x.
  return (Object.hasOwn(user, 'role') && user.role === 'admin')
    || (Object.hasOwn(user, 'isAdmin') && user.isAdmin === true);
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Sign in required' });
  if (!isAdmin(req.user)) return res.status(403).json({ error: 'Administrators only' });
  next();
}

function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'");
  if (req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
  next();
}

function rateLimitAuth(req, res, next) {
  const now = Date.now();
  const windowMs = config.authRateLimitWindowMs;
  const max = config.authRateLimitMax;
  if (authAttempts.size > 1000) {
    for (const [k, entry] of authAttempts) {
      if (entry.resetAt <= now) authAttempts.delete(k);
    }
  }
  const key = req.ip || req.socket?.remoteAddress || 'unknown';
  let entry = authAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + windowMs };
    authAttempts.set(key, entry);
  }
  entry.count += 1;
  if (entry.count > max) {
    const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfter));
    return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  }
  next();
}

module.exports = { attachUser, requireAuth, requireAdmin, isAdmin, securityHeaders, rateLimitAuth };

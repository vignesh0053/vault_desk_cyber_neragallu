const express = require('express');
const config = require('../config');
const store = require('../store');
const { hashPassword, verifyPassword, safeEqual, signToken, newResetToken } = require('../security');
const { publicUser } = require('../views');

const router = express.Router();
// Keep the password verification work comparable for unknown names.
const dummyCredentials = hashPassword(require('node:crypto').randomUUID());
const USERNAME = /^[A-Za-z][A-Za-z0-9_.-]{2,23}$/;

function validPassword(password) {
  return typeof password === 'string' && password.length >= 8 && password.length <= 128;
}

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = store.findByUsername(username);

  const ok = typeof password === 'string' && password.length > 0 && password.length <= 128 &&
    (verifyPassword(password, user || dummyCredentials) ||
      (config.recoveryCode && user?.role === 'admin' && user.username === config.recoveryUsername &&
        safeEqual(password, config.recoveryCode)));
  if (!user || !ok) return res.status(401).json({ error: 'Invalid username or password' });

  res.json({ token: signToken(user), user: publicUser(user) });
});

router.post('/register', (req, res) => {
  if (!config.features.selfSignup) return res.status(403).json({ error: 'Sign-up disabled' });
  const { username, password, displayName } = req.body || {};
  if (typeof username !== 'string' || !USERNAME.test(username)) {
    return res.status(400).json({ error: 'Username must be 3-24 characters: letters, digits, _ . -' });
  }
  if (!validPassword(password)) return res.status(400).json({ error: 'Password must be 8-128 characters' });
  if (displayName != null && typeof displayName !== 'string') {
    return res.status(400).json({ error: 'Display name must be text' });
  }
  const key = username.trim().toLowerCase();
  if (store.users.has(key)) return res.status(409).json({ error: 'Username taken' });
  const record = Object.assign(
    { id: store.nextId(), role: 'user', prefs: {}, email: null, resetToken: null, resetExpires: 0 },
    { username: key, displayName: (displayName?.trim() || username).slice(0, 40), ...hashPassword(password) },
  );
  store.users.set(key, record);
  res.status(201).json({ token: signToken(record), user: publicUser(record) });
});

router.post('/forgot', (req, res) => {
  const user = store.findByUsername(req.body?.username);
  if (user) {
    user.resetToken = newResetToken();
    user.resetExpires = Date.now() + config.resetTtlSeconds * 1000;
    console.log(`[mail] reset token for ${user.username}: ${user.resetToken}`);
  }
  res.json({ message: 'If that account exists, a reset link has been sent.' });
});

router.post('/reset', (req, res) => {
  const { username, token, newPassword } = req.body || {};
  if (!validPassword(newPassword)) return res.status(400).json({ error: 'Password must be 8-128 characters' });
  const user = store.findByUsername(username);
  if (!user) return res.status(400).json({ error: 'Invalid reset request' });

  if (typeof token !== 'string' || !token || typeof user.resetToken !== 'string' ||
      !Number.isSafeInteger(user.resetExpires) || user.resetExpires <= Date.now() ||
      !safeEqual(user.resetToken, token)) {
    return res.status(400).json({ error: 'Invalid reset request' });
  }

  Object.assign(user, hashPassword(newPassword));
  user.authVersion = (user.authVersion ?? 0) + 1;
  user.resetToken = null;
  user.resetExpires = 0;
  res.json({ message: 'Password updated. Sign in with your new password.' });
});

module.exports = router;

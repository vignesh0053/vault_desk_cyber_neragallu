const express = require('express');
const store = require('../store');
const { requireAuth } = require('../middleware');
const { publicUser, directoryEntry } = require('../views');
const { deepMerge, isPlainObject } = require('../merge');

const router = express.Router();
const PROFILE_FIELDS = new Set(['displayName', 'email']);

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.patch('/me', requireAuth, (req, res) => {
  const changes = req.body;
  if (!isPlainObject(changes) || Object.keys(changes).some(key => !PROFILE_FIELDS.has(key))) {
    return res.status(400).json({ error: 'Invalid profile fields' });
  }
  if ('displayName' in changes) {
    if (typeof changes.displayName !== 'string' || !changes.displayName.trim()) {
      return res.status(400).json({ error: 'Display name required' });
    }
    changes.displayName = changes.displayName.trim().slice(0, 40);
  }
  if ('email' in changes && changes.email !== null && (typeof changes.email !== 'string' || changes.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(changes.email))) {
    return res.status(400).json({ error: 'Invalid email' });
  }
  Object.assign(req.user, changes);
  res.json({ user: publicUser(req.user) });
});

router.put('/me/preferences', requireAuth, (req, res) => {
  if (!isPlainObject(req.body)) return res.status(400).json({ error: 'Preferences must be an object' });
  if (Object.hasOwn(req.body, 'theme') && !['system', 'light', 'dark'].includes(req.body.theme)) {
    return res.status(400).json({ error: 'Invalid theme' });
  }
  if (Object.hasOwn(req.body, 'digest') && typeof req.body.digest !== 'boolean') {
    return res.status(400).json({ error: 'Digest must be a boolean' });
  }
  if (!withinLimits(req.body)) return res.status(400).json({ error: 'Preferences too complex' });
  deepMerge(req.user.prefs, req.body);
  res.json({ prefs: req.user.prefs });
});

router.get('/directory', requireAuth, (req, res) => {
  res.json({ people: store.all().map(directoryEntry) });
});

// Check the whole request before changing stored preferences.
function withinLimits(value, depth = 0, budget = { left: 256 }) {
  if (!value || typeof value !== 'object') return true;
  if (depth >= 12) return false;
  const keys = Object.keys(value);
  budget.left -= keys.length;
  return budget.left >= 0 && keys.every(key => withinLimits(value[key], depth + 1, budget));
}

module.exports = router;

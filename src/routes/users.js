const express = require('express');
const store = require('../store');
const { requireAdmin } = require('../middleware');
const { publicUser } = require('../views');

const router = express.Router();

router.get('/', requireAdmin, (req, res) => {
  res.json({ users: store.all().map(publicUser) });
});

function csvCell(value) {
  const text = String(value);
  const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

router.get('/export', requireAdmin, (req, res) => {
  const rows = [['id', 'username', 'displayName', 'email', 'role']];
  for (const user of store.all()) {
    rows.push([user.id, user.username, user.displayName, user.email || '', user.role]);
  }
  const csv = rows.map(row => row.map(csvCell).join(',')).join('\n');
  res.type('text/csv').attachment('vaultdesk-users.csv').send(csv);
});

router.post('/:id/role', requireAdmin, (req, res) => {
  const target = store.findById(Number(req.params.id));
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (!['user', 'auditor', 'admin'].includes(req.body?.role)) return res.status(400).json({ error: 'Unknown role' });
  if (target.id === req.user.id) return res.status(400).json({ error: 'You cannot change your own role' });
  target.role = req.body.role;
  delete target.isAdmin; // An explicit role assignment supersedes the legacy flag.
  res.json({ user: publicUser(target) });
});

module.exports = router;

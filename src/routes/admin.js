const express = require('express');
const store = require('../store');
const { requireAdmin } = require('../middleware');

const router = express.Router();
router.use(requireAdmin);

const VAULT = [
  { id: 'kv-01', name: 'payments-api', owner: 'platform', rotatedDays: 12 },
  { id: 'kv-02', name: 'warehouse-sftp', owner: 'logistics', rotatedDays: 94 },
  { id: 'kv-03', name: 'hr-portal-saml', owner: 'people', rotatedDays: 31 },
  { id: 'kv-04', name: 'backup-s3-writer', owner: 'infra', rotatedDays: 203 },
];

router.get('/stats', (req, res) => {
  const users = store.all();
  res.json({
    totalUsers: users.length,
    admins: users.filter((u) => u.role === 'admin').length,
    staleSecrets: VAULT.filter((s) => s.rotatedDays > 90).length,
  });
});

router.get('/secrets', (req, res) => {
  res.json({ secrets: VAULT });
});

module.exports = router;

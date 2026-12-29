const path = require('path');
const express = require('express');
const config = require('./src/config');
const store = require('./src/store');
const { attachUser, securityHeaders, rateLimitAuth } = require('./src/middleware');

const app = express();
app.disable('x-powered-by');
app.use(securityHeaders);
app.use(express.json({ limit: '50kb' }));
app.use(attachUser);

app.use('/api/auth', rateLimitAuth, require('./src/routes/auth'));
app.use('/api', require('./src/routes/account'));
app.use('/api/users', require('./src/routes/users'));
app.use('/api/admin', require('./src/routes/admin'));

app.get('/api/status', (req, res) => {
  res.json({
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
    users: store.count(),
    build: { appName: config.appName, version: config.version, startedAt: store.startedAt },
  });
});

app.use(express.static(path.join(__dirname, 'public')));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request body too large' });
  console.error('[error]', err);
  res.status(500).json({ error: 'Internal error' });
});

if (require.main === module) {
  store.load();
  app.listen(config.port, () => {
    console.log(`VaultDesk listening on http://localhost:${config.port}`);
  });
}

module.exports = app;

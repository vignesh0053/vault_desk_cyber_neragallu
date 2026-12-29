// Only the original starter listens immediately when imported. Capture that
// Express instance so the same tests can run without competing for port 4101.
module.exports = function loadApp() {
  const express = require('express');
  const listen = express.application.listen;
  let captured;
  express.application.listen = function () { captured = this; };
  try {
    const exported = require('../server');
    return captured || exported;
  } finally {
    express.application.listen = listen;
  }
};

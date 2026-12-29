const crypto = require('crypto');

const RECOVERY_CODE_PATTERN = /^[\x21-\x7E]{16,128}$/;

const envTokenSecret = typeof process.env.TOKEN_SECRET === 'string' && process.env.TOKEN_SECRET.trim()
  ? process.env.TOKEN_SECRET
  : null;

const envRecoveryUsername = typeof process.env.VAULT_RECOVERY_USERNAME === 'string'
  ? process.env.VAULT_RECOVERY_USERNAME.trim().toLowerCase()
  : '';

let envRecoveryCode = null;
if (typeof process.env.VAULT_RECOVERY_CODE === 'string' && process.env.VAULT_RECOVERY_CODE.length > 0) {
  if (RECOVERY_CODE_PATTERN.test(process.env.VAULT_RECOVERY_CODE)) {
    envRecoveryCode = process.env.VAULT_RECOVERY_CODE;
  } else {
    console.warn('[config] VAULT_RECOVERY_CODE ignored: must be 16-128 printable non-whitespace ASCII characters');
  }
}

function positiveInt(value, fallback) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : fallback;
}

module.exports = {
  appName: 'VaultDesk',
  version: '2.4.1',
  port: Number(process.env.PORT) || 4101,
  tokenSecret: envTokenSecret || crypto.randomBytes(32).toString('hex'),
  tokenTtlSeconds: 60 * 60,
  resetTtlSeconds: 15 * 60,
  // Break-glass access requires a dedicated administrator identity and a strong recovery code.
  recoveryCode: envRecoveryCode,
  recoveryUsername: envRecoveryUsername || null,
  authRateLimitMax: positiveInt(process.env.AUTH_RATE_LIMIT_MAX, 60),
  authRateLimitWindowMs: positiveInt(process.env.AUTH_RATE_LIMIT_WINDOW_MS, 60000),
  features: { selfSignup: true, passwordReset: true, csvExport: true },
};

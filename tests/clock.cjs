// Loaded only by the test subprocess. Move its clock without changing the
// operating-system clock or application source, so expiry can be tested quickly.
const fs = require('node:fs');
const clockFile = process.env.VAULTDESK_TEST_CLOCK_FILE;
if (clockFile) {
  const realNow = Date.now.bind(Date);
  Date.now = () => realNow() + (Number(fs.readFileSync(clockFile, 'utf8')) || 0);
}

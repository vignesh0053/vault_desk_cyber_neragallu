const fs = require('fs');
const path = require('path');

const users = new Map();
let lastId = 0;

function load() {
  const file = process.env.USERS_FILE || path.join(__dirname, '..', 'data', 'users.json');
  const seed = JSON.parse(fs.readFileSync(file, 'utf8'));
  users.clear();
  for (const record of seed) {
    users.set(record.username, { prefs: {}, resetToken: null, resetExpires: 0, ...record });
    lastId = Math.max(lastId, record.id);
  }
}

function nextId() {
  lastId += 1;
  return lastId;
}

function findByUsername(username) {
  if (typeof username !== 'string') return undefined;
  return users.get(username.trim().toLowerCase());
}

function findById(id) {
  for (const user of users.values()) if (user.id === id) return user;
  return undefined;
}

function all() {
  return [...users.values()].sort((a, b) => a.id - b.id);
}

module.exports = {
  users,
  load,
  nextId,
  findByUsername,
  findById,
  all,
  count: () => users.size,
  startedAt: new Date().toISOString(),
};

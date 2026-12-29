function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    email: user.email,
    role: user.role,
    prefs: user.prefs,
  };
}

function directoryEntry(user) {
  const { id, username, displayName, role, lastSeen } = user;
  return { id, username, displayName, role, lastSeen: lastSeen || null };
}

module.exports = { publicUser, directoryEntry };

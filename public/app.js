const state = { token: sessionStorage.getItem('vd_token'), user: null };
const $ = (sel) => document.querySelector(sel);

async function api(path, options = {}) {
  const session = state.token;
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(path, { ...options, headers, body: options.body && JSON.stringify(options.body) });
  if (res.ok && res.headers.get('content-type')?.startsWith('text/csv')) return res.blob();
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
  if (session !== state.token) throw new Error('Session changed');
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

const formData = (form) => Object.fromEntries(new FormData(form).entries());
const say = (el, text, ok = false) => { el.textContent = text; el.classList.toggle('ok', ok); };

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

document.querySelectorAll('[data-tab]').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('[data-tab]').forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
    document.querySelectorAll('.tab-body').forEach((body) => { body.hidden = body.id !== tab.dataset.tab; });
    say($('#auth-msg'), '');
  });
});

function signedIn({ token, user }) {
  state.token = token;
  sessionStorage.setItem('vd_token', token);
  state.user = user;
  render();
}

$('#login').addEventListener('submit', async (e) => {
  e.preventDefault();
  try { signedIn(await api('/api/auth/login', { method: 'POST', body: formData(e.target) })); }
  catch (err) { say($('#auth-msg'), err.message); }
});

$('#register').addEventListener('submit', async (e) => {
  e.preventDefault();
  try { signedIn(await api('/api/auth/register', { method: 'POST', body: formData(e.target) })); }
  catch (err) { say($('#auth-msg'), err.message); }
});

$('#forgot').addEventListener('submit', async (e) => {
  e.preventDefault();
  try { say($('#auth-msg'), (await api('/api/auth/forgot', { method: 'POST', body: formData(e.target) })).message, true); }
  catch (err) { say($('#auth-msg'), err.message); }
});

$('#reset-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try { say($('#auth-msg'), (await api('/api/auth/reset', { method: 'POST', body: formData(e.target) })).message, true); }
  catch (err) { say($('#auth-msg'), err.message); }
});

function clearAuthenticatedUi() {
  for (const sel of ['#login', '#register', '#forgot', '#reset-form', '#profile', '#prefs']) {
    $(sel).reset();
  }
  $('#directory').replaceChildren();
  $('#stats').replaceChildren();
  $('#secrets').replaceChildren();
  $('#whoami').textContent = '';
  $('#admin').hidden = true;
  say($('#profile-msg'), '');
  say($('#auth-msg'), '');
}

$('#logout').addEventListener('click', () => {
  sessionStorage.removeItem('vd_token');
  state.token = null;
  state.user = null;
  clearAuthenticatedUi();
  say($('#export-msg'), '');
  render();
});

$('#profile').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = formData(e.target);
  if (!body.email) body.email = null;
  try {
    state.user = (await api('/api/me', { method: 'PATCH', body })).user;
    say($('#profile-msg'), 'Profile saved', true);
    render();
  } catch (err) { say($('#profile-msg'), err.message); }
});

$('#prefs').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = { theme: e.target.theme.value, digest: e.target.digest.checked };
  try {
    state.user.prefs = (await api('/api/me/preferences', { method: 'PUT', body })).prefs;
    say($('#profile-msg'), 'Preferences saved', true);
  } catch (err) { say($('#profile-msg'), err.message); }
});

async function loadDirectory() {
  const { people } = await api('/api/directory');
  const list = $('#directory');
  list.replaceChildren(...people.map((p) => {
    const li = el('li');
    li.append(el('strong', p.displayName), el('span', `@${p.username}`, 'muted'), el('span', p.role, `badge ${p.role}`));
    return li;
  }));
}

$('#export').addEventListener('click', async () => {
  const message = $('#export-msg');
  say(message, '');
  try {
    const csv = await api('/api/users/export');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(csv);
    link.download = 'vaultdesk-users.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 0);
  } catch (err) {
    say(message, err.message);
  }
});

async function loadAdmin() {
  const [stats, { secrets }] = await Promise.all([api('/api/admin/stats'), api('/api/admin/secrets')]);
  const dl = $('#stats');
  dl.replaceChildren();
  for (const [label, value] of [['Users', stats.totalUsers], ['Admins', stats.admins], ['Stale secrets', stats.staleSecrets]]) {
    const box = el('div');
    box.append(el('dt', label), el('dd', String(value)));
    dl.append(box);
  }
  $('#secrets').replaceChildren(...secrets.map((s) => {
    const tr = el('tr');
    tr.append(el('td', s.name), el('td', s.owner), el('td', `${s.rotatedDays} days ago`, s.rotatedDays > 90 ? 'warn' : ''));
    return tr;
  }));
}

async function render() {
  if (state.token && !state.user) {
    try { state.user = (await api('/api/me')).user; } catch { state.token = null; sessionStorage.removeItem('vd_token'); }
  }
  const signed = Boolean(state.user);
  $('#auth').hidden = signed;
  $('#app').hidden = !signed;
  $('#nav').hidden = !signed;
  if (!signed) return;

  $('#whoami').textContent = `${state.user.displayName} (${state.user.role})`;
  $('#profile').displayName.value = state.user.displayName;
  $('#profile').email.value = state.user.email || '';
  $('#prefs').theme.value = state.user.prefs?.theme || 'system';
  $('#prefs').digest.checked = Boolean(state.user.prefs?.digest);

  const admin = state.user.role === 'admin';
  $('#admin').hidden = !admin;
  const session = state.token;
  try {
    await loadDirectory();
    if (admin && session === state.token) await loadAdmin();
  } catch (err) {
    if (session === state.token) say($('#profile-msg'), err.message);
  }
}

render();

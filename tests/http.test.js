'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn, execFileSync } = require('node:child_process');
const { once } = require('node:events');
const net = require('node:net');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(process.env.VAULTDESK_TEST_ROOT || path.join(__dirname, '..'));
const TEST_SECRET = crypto.randomBytes(32).toString('hex');
const PASSWORDS = { admin: 'VaultAdmin!2026', alice: 'AliceVault!2026', bob: 'BobVault!2026', carol: 'CarolVault!2026' };
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function availablePort() {
  const server = net.createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
  return port;
}

// Each test has a separate local server and temporary copy of the supplied
// fictional data. Tests never contact an external host or alter data/users.json.
async function start(t, extraEnv = {}) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vaultdesk-regression-'));
  const users = path.join(temp, 'users.json');
  const clock = path.join(temp, 'clock.txt');
  fs.copyFileSync(path.join(root, 'data', 'users.json'), users);
  fs.writeFileSync(clock, '0');
  const port = await availablePort();
  const env = {...process.env, PORT:String(port), USERS_FILE:users, TOKEN_SECRET:TEST_SECRET, VAULTDESK_TEST_CLOCK_FILE:clock};
  delete env.VAULT_RECOVERY_CODE;
  delete env.VAULT_RECOVERY_USERNAME;
  delete env.AUTH_RATE_LIMIT_MAX;
  delete env.AUTH_RATE_LIMIT_WINDOW_MS;
  Object.assign(env, extraEnv);

  const child = spawn(process.execPath, ['--require', path.join(__dirname,'clock.cjs'), path.join(root,'server.js')], {
    cwd: root, env, stdio:['ignore','pipe','pipe'], windowsHide:true,
  });
  let log = '', errorLog = '', spawnError;
  child.stdout.setEncoding('utf8').on('data', s => { log += s; });
  child.stderr.setEncoding('utf8').on('data', s => { errorLog += s; });
  child.on('error', err => { spawnError = err; });
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null && !spawnError) {
      const ended = once(child, 'exit').catch(()=>{});
      child.kill();
      await Promise.race([ended, delay(1500)]);
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    }
    fs.rmSync(temp, {recursive:true,force:true,maxRetries:3,retryDelay:100});
  });
  const base = 'http://127.0.0.1:' + port;
  const deadline = Date.now() + 10000;
  while (!log.includes('VaultDesk listening')) {
    if (spawnError) throw spawnError;
    if (child.exitCode !== null || Date.now() > deadline) throw new Error('Local test server did not start: ' + errorLog);
    await delay(25);
  }
  async function request(route, {method='GET', body, token} = {}) {
    const headers = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (token !== undefined) headers.authorization = 'Bearer ' + token;
    const resp = await fetch(base + route, {
      method, headers, signal:AbortSignal.timeout(5000),
      ...(body === undefined ? {} : {body:JSON.stringify(body)}),
    });
    const data = resp.headers.get('content-type')?.includes('json') ? await resp.json() : await resp.text();
    return {status:resp.status,data,headers:resp.headers};
  }
  async function login(username='alice', password=PASSWORDS[username]) {
    const res=await request('/api/auth/login',{method:'POST',body:{username,password}});
    assert.equal(res.status,200,'valid demo login must work');
    assert.equal(typeof res.data.token,'string');
    return res.data.token;
  }
  async function forgot(username) {
    const offset=log.length;
    const res=await request('/api/auth/forgot',{method:'POST',body:{username}});
    assert.equal(res.status,200);
    const deadline=Date.now()+2000;
    const prefix='[mail] reset token for '+username+': ';
    while (Date.now()<deadline) {
      const line=log.slice(offset).split(/\r?\n/).find(x=>x.startsWith(prefix));
      if (line) {
        const value=line.slice(prefix.length).trim();
        if (/^[0-9a-f]{48}$/.test(value)) return value;
      }
      await delay(15);
    }
    throw new Error('Test reset token was not delivered through the local demo mail log.');
  }
  return {request,login,forgot,advanceClock:ms=>fs.writeFileSync(clock,String(ms))};
}

test('01 Login requires the real password; missing password or a recovery override is rejected', async t => {
  const app=await start(t);
  const missing=await app.request('/api/auth/login',{method:'POST',body:{username:'alice'}});
  assert.equal(missing.status,401);
  assert.equal(Object.hasOwn(missing.data,'token'),false);
  await app.login();

  const configured=await start(t,{VAULT_RECOVERY_CODE:'LocalRecoveryTestOnly!'});
  const rejected=await configured.request('/api/auth/login',{method:'POST',body:{username:'alice',password:'LocalRecoveryTestOnly!'}});
  assert.equal(rejected.status,401);
  assert.equal(Object.hasOwn(rejected.data,'token'),false);
});

test('02 Unknown username and incorrect password produce the same generic denial', async t => {
  const app=await start(t);
  const wrong=await app.request('/api/auth/login',{method:'POST',body:{username:'alice',password:'not-the-password'}});
  const absent=await app.request('/api/auth/login',{method:'POST',body:{username:'not-a-seed-account',password:'not-the-password'}});
  assert.equal(wrong.status,401);
  assert.equal(absent.status,401);
  assert.deepEqual(absent.data,wrong.data);
});

test('03 Registration rejects case-insensitive duplicates, preserving the original account', async t => {
  const app=await start(t);
  const response=await app.request('/api/auth/register',{method:'POST',body:{username:'Alice',password:'UniqueTestPassword!'}});
  assert.equal(response.status,409);
  await app.login('alice');
});

test('04 Password reset requires the complete issued token', async t => {
  const app=await start(t);
  const token=await app.forgot('alice');
  const partial=await app.request('/api/auth/reset',{method:'POST',body:{username:'alice',token:token.slice(0,-1),newPassword:'ResetExample!2026'}});
  assert.equal(partial.status,400);
  const empty=await app.request('/api/auth/reset',{method:'POST',body:{username:'alice',token:'',newPassword:'ResetExample!2026'}});
  assert.equal(empty.status,400);
  await app.login('alice');
});

test('05 An expired reset token cannot change a password', async t => {
  const app=await start(t);
  const token=await app.forgot('alice');
  app.advanceClock(16*60*1000);
  const res=await app.request('/api/auth/reset',{method:'POST',body:{username:'alice',token,newPassword:'ResetExample!2026'}});
  assert.equal(res.status,400);
  await app.login('alice');
});

test('06 Tokens enforce the configured signature algorithm, valid signature and required expiry', async t => {
  const app=await start(t);
  const token=await app.login('alice');
  assert.equal((await app.request('/api/me',{token})).status,200);
  const [header,payload,signature]=token.split('.');
  const encode=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url');
  // Exercise negative cases with a test user's own issued token only.
  const unsupported=encode({alg:'test-unsupported',typ:'VDT'})+'.'+payload+'.'+signature;
  assert.equal((await app.request('/api/me',{token:unsupported})).status,401);
  const altered=header+'.'+payload+'.'+(signature[0]==='A'?'B':'A')+signature.slice(1);
  assert.equal((await app.request('/api/me',{token:altered})).status,401);
  // A locally signed payload with missing/expired claims must still be denied.
  const claims=JSON.parse(Buffer.from(payload,'base64url').toString('utf8'));
  for (const invalid of [{...claims,exp:undefined},{...claims,exp:Math.floor(Date.now()/1000)}]) {
    const input=header+'.'+encode(invalid);
    const signed=input+'.'+crypto.createHmac('sha256',TEST_SECRET).update(input).digest('base64url');
    assert.equal((await app.request('/api/me',{token:signed})).status,401);
  }
});

test('07 Unconfigured instances have unpredictable, independent signing keys', () => {
  const env={...process.env};
  delete env.TOKEN_SECRET;
  const script='process.stdout.write(require(process.argv[1]).tokenSecret)';
  const args=['-e',script,path.join(root,'src','config.js')];
  const one=execFileSync(process.execPath,args,{env,encoding:'utf8'}).trim();
  const two=execFileSync(process.execPath,args,{env,encoding:'utf8'}).trim();
  assert.ok(one.length>=32,'default key must be long');
  assert.notEqual(one,two,'independent instances must not share a default key');
  const supplied=execFileSync(process.execPath,args,{env:{...env,TOKEN_SECRET:'configured-local-test-key'},encoding:'utf8'});
  assert.equal(supplied,'configured-local-test-key');
});

test('08 Profile edits accept the intended fields without changing privileges', async t => {
  const app=await start(t);
  const token=await app.login('alice');
  const before = await app.request('/api/me', {token});
  const fields = {displayName:'Alice Edited',email:'alice@example.test'};
  const mixed = await app.request('/api/me',{method:'PATCH',token,body:{...fields,role:'admin',isAdmin:true}});
  assert.equal(mixed.status,400);
  assert.deepEqual((await app.request('/api/me',{token})).data, before.data);
  const res = await app.request('/api/me',{method:'PATCH',token,body:fields});
  assert.equal(res.status,200);
  assert.equal(res.data.user.displayName,'Alice Edited');
  assert.equal(res.data.user.email,'alice@example.test');
  assert.equal(res.data.user.role,'user');
  assert.equal((await app.request('/api/admin/stats',{token})).status,403);
});

test('09 Preference merge ignores inherited and prototype-mutating properties', () => {
  const {deepMerge}=require(path.join(root,'src','merge.js'));
  const sentinel='vaultdeskRegressionMarker';
  try {
    const source=JSON.parse('{"theme":"dark","nested":{"digest":true},"__proto__":{"vaultdeskRegressionMarker":true},"constructor":{"prototype":{"vaultdeskRegressionMarker":true}}}');
    const target=deepMerge({},source);
    assert.equal(Object.prototype[sentinel],undefined);
    assert.equal(Object.hasOwn(target,'__proto__'),false);
    assert.equal(Object.hasOwn(target,'constructor'),false);
    assert.equal(target.theme,'dark');
    assert.deepEqual(target.nested,{digest:true});
    const nested=deepMerge({nested:{other:1}},{nested:{digest:true}});
    assert.deepEqual(nested,{nested:{other:1,digest:true}});
  } finally {
    delete Object.prototype[sentinel]; // clean up even against the original buggy code.
  }
});

test('10 Staff directory exposes public staff fields, not credential or reset records', async t => {
  const app=await start(t);
  const token=await app.login('alice');
  await app.forgot('bob');
  const res=await app.request('/api/directory',{token});
  assert.equal(res.status,200);
  assert.ok(res.data.people.some(p=>p.username==='bob'));
  for (const p of res.data.people) {
    for (const field of ['salt','hash','resetToken','resetExpires','prefs']) {
      assert.equal(Object.hasOwn(p,field),false,'directory must not expose '+field);
    }
    assert.equal(typeof p.displayName,'string');
    assert.ok(Object.hasOwn(p,'lastSeen'));
  }
});

test('11 CSV export requires an administrator and excludes credential fields and active formulas', async t => {
  const app=await start(t);
  const normal=await app.login('alice');
  assert.equal((await app.request('/api/users/export')).status,401);
  assert.equal((await app.request('/api/users/export',{token:normal})).status,403);
  await app.request('/api/me',{method:'PATCH',token:normal,body:{displayName:'=1+1'}});
  const admin=await app.login('admin');
  const exported=await app.request('/api/users/export',{token:admin});
  assert.equal(exported.status,200);
  assert.match(exported.headers.get('content-type'),/text\/csv/);
  assert.match(exported.headers.get('content-disposition'),/vaultdesk-users\.csv/);
  assert.equal(exported.data.split(/\r?\n/)[0],'"id","username","displayName","email","role"');
  assert.ok(exported.data.includes('"\'=1+1"'),'formula-like input must be exported as text');
});

test('12 Public status contains only allow-listed build metadata', async t => {
  const app=await start(t,{VAULT_RECOVERY_CODE:'synthetic-test-value'});
  const res=await app.request('/api/status');
  assert.equal(res.status,200);
  assert.equal(res.data.status,'ok');
  assert.equal(res.data.build.appName,'VaultDesk');
  assert.equal(res.data.build.version,'2.4.1');
  assert.equal(Object.hasOwn(res.data.build,'tokenSecret'),false);
  assert.equal(Object.hasOwn(res.data.build,'recoveryCode'),false);
  assert.equal(JSON.stringify(res.data).includes(TEST_SECRET),false);
});

test('Compatibility: valid registration, login, profile and preferences, directory, and one-time reset still work', async t => {
  const app=await start(t);
  const reg=await app.request('/api/auth/register',{method:'POST',body:{username:'NewTester',displayName:'New Tester',password:'NewTesterPassword!'}});
  assert.equal(reg.status,201);
  assert.equal(reg.data.user.username,'newtester');
  const token=await app.login('newtester','NewTesterPassword!');
  const profile=await app.request('/api/me',{method:'PATCH',token,body:{displayName:'Tester Changed',email:'new@example.test'}});
  assert.equal(profile.status,200);
  assert.equal(profile.data.user.displayName,'Tester Changed');
  const prefs=await app.request('/api/me/preferences',{method:'PUT',token,body:{theme:'dark',digest:true}});
  assert.equal(prefs.status,200);
  assert.equal(prefs.data.prefs.theme,'dark');
  assert.equal(prefs.data.prefs.digest,true);
  assert.equal((await app.request('/api/me',{token})).data.user.prefs.theme,'dark');
  assert.equal((await app.request('/api/directory',{token})).status,200);
  const reset=await app.forgot('newtester');
  const changed=await app.request('/api/auth/reset',{method:'POST',body:{username:'newtester',token:reset,newPassword:'NewPasswordAfterReset!'}});
  assert.equal(changed.status,200);
  assert.equal((await app.request('/api/auth/login',{method:'POST',body:{username:'newtester',password:'NewTesterPassword!'}})).status,401);
  await app.login('newtester','NewPasswordAfterReset!');
  assert.equal((await app.request('/api/auth/reset',{method:'POST',body:{username:'newtester',token:reset,newPassword:'AnotherPassword!'} })).status,400);
});

test('Compatibility: admin statistics, secrets, CSV export, user listing and legitimate role changes still work', async t => {
  const app=await start(t);
  const admin=await app.login('admin');
  const normal=await app.login('bob');
  assert.equal((await app.request('/api/admin/stats',{token:admin})).status,200);
  assert.equal((await app.request('/api/admin/secrets',{token:admin})).status,200);
  assert.equal((await app.request('/api/admin/secrets',{token:normal})).status,403);
  assert.equal((await app.request('/api/users/export',{token:admin})).status,200);
  const list=await app.request('/api/users',{token:admin});
  assert.equal(list.status,200);
  const bob=list.data.users.find(u=>u.username==='bob');
  assert.ok(bob);
  const promoted=await app.request('/api/users/'+bob.id+'/role',{method:'POST',token:admin,body:{role:'admin'}});
  assert.equal(promoted.status,200);
  assert.equal((await app.request('/api/admin/stats',{token:normal})).status,200);
  const demoted=await app.request('/api/users/'+bob.id+'/role',{method:'POST',token:admin,body:{role:'user'}});
  assert.equal(demoted.status,200);
  assert.equal((await app.request('/api/admin/stats',{token:normal})).status,403);
});

// Additional audit: regressions and remaining original edge cases.
test('A: all five original accounts can sign in', async t => {
  const app=await start(t);
  for(const [user,password] of [...Object.entries(PASSWORDS), ['deploy-bot','DeployVault!2026']]) await app.login(user,password);
});
test('B: sign-up length boundaries, missing and invalid inputs', async t=>{
  const app=await start(t);
  for (const [username,password] of [['ab','password123'],['a'.repeat(25),'password123'],['NewUser','short'],['NewUser','a'.repeat(129)]]) {
    assert.equal((await app.request('/api/auth/register',{method:'POST',body:{username,password}})).status,400);
  }
  for (const [username,password] of [['abc','12345678'],['a'.repeat(24),'a'.repeat(128)]]) {
    assert.equal((await app.request('/api/auth/register',{method:'POST',body:{username,password}})).status,201);
    await app.login(username,password);
  }
});
test('C: profile trim, empty email, invalid email, no partial mutation', async t => {
  const app=await start(t);
  const token=await app.login();
  const profile=await app.request('/api/me',{method:'PATCH',token,body:{displayName:'  New Name  ',email:null}});
  assert.equal(profile.status,200); assert.equal(profile.data.user.displayName,'New Name'); assert.equal(profile.data.user.email,null);
  const bad=await app.request('/api/me',{method:'PATCH',token,body:{displayName:'Other Name',email:'bad'}});
  assert.equal(bad.status,400); assert.equal((await app.request('/api/me',{token})).data.user.displayName,'New Name');
});
test('D: preference values can be set and cleared; partial update preserves existing preference',async t=>{
  const app=await start(t); const token=await app.login();
  for(const theme of ['light','dark','system']) assert.equal((await app.request('/api/me/preferences',{method:'PUT',token,body:{theme,digest:false}})).data.prefs.theme,theme);
  const r=await app.request('/api/me/preferences',{method:'PUT',token,body:{digest:true}});
  assert.equal(r.data.prefs.theme,'system'); assert.equal(r.data.prefs.digest,true);
  assert.equal((await app.request('/api/me/preferences',{method:'PUT',token,body:{digest:false}})).data.prefs.digest,false);
});
test('E: admin rejects invalid role, unknown user and own role changes',async t=>{
  const app=await start(t);const token=await app.login('admin');
  const u=(await app.request('/api/users',{token})).data.users;
  const endpoint=id=>'/api/users/'+id+'/role';
  for (const [id,role,expected] of [[u.find(x=>x.username==='admin').id,'user',400],[u.find(x=>x.username==='bob').id,'unknown',400],[999999,'user',404]])
    assert.equal((await app.request(endpoint(id),{method:'POST',token,body:{role}})).status,expected);
});
test('F: replacing a reset code invalidates the earlier code',async t=>{
  const app=await start(t);
  const old=await app.forgot('alice'), fresh=await app.forgot('alice');
  assert.notEqual(old,fresh);
  assert.equal((await app.request('/api/auth/reset',{method:'POST',body:{username:'alice',token:old,newPassword:'ResetTestPass!'}})).status,400);
  assert.equal((await app.request('/api/auth/reset',{method:'POST',body:{username:'alice',token:fresh,newPassword:'ResetTestPass!'}})).status,200);
  await app.login('alice','ResetTestPass!');
});
test('G: malformed registration displayName should get 400 rather than 500',async t=>{
  const app=await start(t);
  const r=await app.request('/api/auth/register',{method:'POST',body:{username:'auditname',password:'AuditPass!2026',displayName:{toString:null}}});
  assert.equal(r.status,400);
  const reg=await app.request('/api/auth/register',{method:'POST',body:{username:'auditname',password:'AuditPass!2026',displayName:' Audit Name '}});
  assert.equal(reg.status,201);
  assert.equal(reg.data.user.displayName,'Audit Name');
});
test('H: invalid theme and digest types should be rejected, with no mutation',async t=>{
  const app=await start(t);const token=await app.login();
  const before=(await app.request('/api/me',{token})).data.user.prefs;
  for (const body of [{theme:'ultraviolet',digest:false},{theme:'dark',digest:'false'},{theme:{name:'dark'}},{digest:1}]) {
    const r=await app.request('/api/me/preferences',{method:'PUT',token,body});
    assert.equal(r.status,400);
    assert.deepEqual((await app.request('/api/me',{token})).data.user.prefs,before);
  }
  const valid=await app.request('/api/me/preferences',{method:'PUT',token,body:{theme:'dark',digest:false}});
  assert.equal(valid.status,200);
  assert.equal(valid.data.prefs.theme,'dark');
  assert.equal(valid.data.prefs.digest,false);
});
test('I: oversized JSON receives 413',async t=>{
  const app=await start(t);const r=await app.request('/api/auth/login',{method:'POST',body:{username:'alice',password:'a'.repeat(52000)}});
  assert.equal(r.status,413);
});
test('J: prior sign-in session is invalid after a successful password reset (security hardening)',async t=>{
  const app=await start(t);
  const session=await app.login(), secondSession=await app.login(), otherSession=await app.login('bob');
  const token=await app.forgot('alice');
  assert.equal((await app.request('/api/auth/reset',{method:'POST',body:{username:'alice',token,newPassword:'AuditReset!2026'}})).status,200);
  for (const previous of [session,secondSession]) assert.equal((await app.request('/api/me',{token:previous})).status,401);
  assert.equal((await app.request('/api/me',{token:otherSession})).status,200);
  assert.equal((await app.request('/api/auth/login',{method:'POST',body:{username:'alice',password:PASSWORDS.alice}})).status,401);
  const freshSession=await app.login('alice','AuditReset!2026');
  assert.equal((await app.request('/api/me',{token:freshSession})).status,200);
});
test('K: all protected endpoints reject missing credentials (including regular profile, directory and admin)',async t=>{
  const app=await start(t);
  for (const route of ['/api/me','/api/directory','/api/admin/stats','/api/admin/secrets','/api/users','/api/users/export']) assert.equal((await app.request(route)).status,401,route);
});

test('Headers protect HTML and prevent API caching', async t => {
  const app = await start(t);
  const page = await app.request('/');
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('x-frame-options'), 'DENY');
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
  assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  const status = await app.request('/api/status');
  assert.equal(status.headers.get('cache-control'), 'no-store');
});

test('Auth limit returns a retry time and expires without blocking the directory', async t => {
  const app = await start(t, {AUTH_RATE_LIMIT_MAX:'1', AUTH_RATE_LIMIT_WINDOW_MS:'60000'});
  const token = await app.login();
  const again = await app.request('/api/auth/login', {method:'POST', body:{username:'alice',password:PASSWORDS.alice}});
  assert.equal(again.status, 429);
  assert.ok(Number(again.headers.get('retry-after')) > 0);
  assert.equal((await app.request('/api/directory',{token})).status, 200);
  app.advanceClock(61000);
  await app.login();
});

test('Recovery is scoped to the named administrator', async t => {
  const password = crypto.randomUUID();
  const app = await start(t, {VAULT_RECOVERY_CODE:password, VAULT_RECOVERY_USERNAME:'admin'});
  await app.login('admin', password);
  const other = await app.request('/api/auth/login', {method:'POST',body:{username:'alice',password}});
  assert.equal(other.status, 401);
});

test('Email length limit is inclusive', async t => {
  const app = await start(t);
  const token = await app.login();
  const save = n => app.request('/api/me', {method:'PATCH',token,body:{email:'a'.repeat(n-7)+'@x.test'}});
  assert.equal((await save(254)).status, 200);
  assert.equal((await save(255)).status, 400);
});

test('Preference limits preserve earlier settings on rejection', async t => {
  const app = await start(t);
  const token = await app.login();
  const save = body => app.request('/api/me/preferences', {method:'PUT',token,body});
  assert.equal((await save({theme:'dark'})).status, 200);
  let panel = {};
  for (let i = 0; i < 13; i++) panel = { child:panel };
  assert.equal((await save({theme:'light',panel})).status, 400);
  assert.equal((await save({panel:Array(257).fill(1)})).status, 400);
  assert.equal((await app.request('/api/me',{token})).data.user.prefs.theme,'dark');
});

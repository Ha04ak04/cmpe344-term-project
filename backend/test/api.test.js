import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createApi } from '../src/api.js';
import { hashPassword } from '../src/auth.js';
import { createFrontendHandler } from '../src/frontend.js';

async function start(t, db, frontend) {
  const server = createApi(db, 'http://localhost:5173', frontend);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return (path, options) => fetch('http://127.0.0.1:' + server.address().port + path, options);
}

test('health, readiness, and frontend preflight', async t => {
  const call = await start(t, null);
  assert.equal((await call('/')).status, 404);
  assert.equal((await call('/api/health')).status, 200);
  assert.equal((await call('/api/ready')).status, 503);
  const options = await call('/api/complaints', {
    method: 'OPTIONS',
    headers: { Origin: 'http://localhost:5173' },
  });
  assert.equal(options.status, 204);
  assert.equal(options.headers.get('access-control-allow-origin'), 'http://localhost:5173');
});

test('production frontend serves known routes, assets and chat on the API origin', async t => {
  const fixture = await mkdtemp(join(tmpdir(), 'smartcity-frontend-'));
  t.after(() => rm(fixture, { recursive: true, force: true }));
  const dist = join(fixture, 'dist');
  const assets = join(dist, 'assets');
  const outside = join(fixture, 'outside');
  await mkdir(assets, { recursive: true });
  await mkdir(outside);
  const index = '<!doctype html><div id="root"></div>';
  await writeFile(join(dist, 'index.html'), index);
  await writeFile(join(dist, 'smartcity.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  await writeFile(join(assets, 'index-built.js'), 'export {};');
  await writeFile(join(assets, 'theme.css'), 'body{margin:0}');
  await writeFile(join(assets, 'inter.woff2'), 'test font');
  await writeFile(join(outside, 'outside.js'), 'not a public asset');
  let junctionCreated = false;
  try {
    await symlink(outside, join(dist, 'linked'), 'junction');
    junctionCreated = true;
  } catch (error) {
    if (!['EACCES', 'ENOTSUP', 'EPERM'].includes(error.code)) throw error;
    t.diagnostic('This environment does not permit creating a linked fixture directory.');
  }

  const call = await start(t, null, await createFrontendHandler(dist));
  for (const route of ['/', '/login', '/profile/', '/complaints/42?view=timeline', '/repairs/3/edit']) {
    const page = await call(route);
    assert.equal(page.status, 200, route);
    assert.match(page.headers.get('content-type'), /^text\/html/);
    assert.equal(await page.text(), index);
  }
  for (const [path, type] of [
    ['/assets/index-built.js', 'text/javascript; charset=utf-8'],
    ['/assets/theme.css', 'text/css; charset=utf-8'],
    ['/assets/inter.woff2', 'font/woff2'],
    ['/smartcity.svg', 'image/svg+xml'],
  ]) {
    const asset = await call(path, { method: 'HEAD' });
    assert.equal(asset.status, 200, path);
    assert.equal(asset.headers.get('content-type'), type);
    assert.equal(await asset.text(), '');
    assert.ok(Number(asset.headers.get('content-length')) > 0);
  }
  assert.equal(await (await call('/assets/index-built.js')).text(), 'export {};');
  const missingPaths = ['/unknown-page', '/assets/missing.js', '/%2e%2e%2foutside/outside.js'];
  if (junctionCreated) missingPaths.push('/linked/outside.js');
  for (const missing of missingPaths) {
    assert.equal((await call(missing)).status, 404, missing);
  }
  const postPage = await call('/login', { method: 'POST' });
  assert.equal(postPage.status, 405);
  assert.equal(postPage.headers.get('allow'), 'GET, HEAD');

  assert.equal((await call('/api/health')).status, 200);
  assert.match(await (await call('/chat')).text(), /id="chat-form"/);
  const chat = await call('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: 'How do I track my complaint?' }),
  });
  assert.equal(chat.status, 200);
  assert.equal((await chat.json()).topic, 'complaint-status');
});

test('production frontend fails clearly when the frontend build is missing', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'smartcity-no-build-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await assert.rejects(createFrontendHandler(directory), /SERVE_FRONTEND=true requires a built frontend/);
});

test('chat answers project questions in Arabic, English, and Turkish without a database', async t => {
  const call = await start(t, null);
  const ask = async (question, options) => {
    const response = await call('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, ...options }),
    });
    assert.equal(response.status, 200);
    return response.json();
  };
  const submission = await ask('كيف أقدّم شكوى؟');
  assert.equal(submission.topic, 'submit-complaint');
  assert.equal(submission.language, 'ar');
  assert.match(submission.answer, /مواطن/);
  assert.ok(submission.suggestions.length > 0);

  const tracking = await ask('How do I track my complaint?');
  assert.equal(tracking.topic, 'complaint-status');
  assert.equal(tracking.language, 'en');
  assert.match(tracking.answer, /Pending/);
  assert.equal((await ask('احكيلي أكثر', { topic: tracking.topic })).topic, tracking.topic);
  assert.equal((await ask('What is the capital of Japan?')).topic, null);

  const turkish = await ask('Nasıl şikâyet gönderirim?');
  assert.equal(turkish.topic, 'submit-complaint');
  assert.equal(turkish.language, 'tr');
  assert.match(turkish.answer, /Vatandaş hesabınızla/);

  const preferred = await ask('How do I track my complaint?', { language: 'tr' });
  assert.equal(preferred.topic, 'complaint-status');
  assert.equal(preferred.language, 'tr');
  assert.match(preferred.answer, /Beklemede/);
  assert.ok(preferred.suggestions.some(suggestion => /şikâyet/i.test(suggestion)));
  assert.equal((await ask('كيف أقدّم شكوى؟', { language: 'en' })).language, 'en');
  assert.match((await ask('Hava nasıl?', { language: 'tr' })).answer, /güvenilir bir yanıtım yok/);
});

test('chat serves its page and validates public requests', async t => {
  const call = await start(t, null);
  const page = await call('/chat');
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-type'), /text\/html/);
  assert.match(page.headers.get('content-security-policy'), /default-src 'self'/);
  assert.match(await page.text(), /id="chat-form"/);
  assert.match((await call('/chat/chat.js')).headers.get('content-type'), /text\/javascript/);
  assert.match((await call('/chat/chat.css')).headers.get('content-type'), /text\/css/);
  const badMethod = await call('/api/chat');
  assert.equal(badMethod.status, 405);
  assert.equal(badMethod.headers.get('allow'), 'POST');
  const invalid = await call('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: 'a'.repeat(401) }),
  });
  assert.equal(invalid.status, 400);
  const unsupported = await call('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: 'How do I sign in?', language: 'de' }),
  });
  assert.equal(unsupported.status, 400);
});

test('citizen signs in, submits under their own identity, and signs out', async t => {
  const password = 'testing-password-only';
  const PasswordHash = await hashPassword(password);
  const user = { UserID: 1, Usertype: 'CITIZEN', CitizenID: 8 };
  let tokenHash;
  const db = {
    async execute(sql, params) {
      if (sql.startsWith('SELECT UserID')) return [[{ UserID: 1, PasswordHash }]];
      if (sql.startsWith('DELETE FROM ApiSessions WHERE UserID')) return [{}];
      if (sql.startsWith('INSERT INTO ApiSessions')) {
        [tokenHash] = params;
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith('SELECT u.UserID')) return [params[0] === tokenHash ? [user] : []];
      if (sql.startsWith('INSERT INTO Complaints')) {
        assert.deepEqual(params, [12, 8, null, null, 'Street light', 'Pending']);
        return [{}];
      }
      if (sql.includes('FROM Complaints')) {
        assert.match(sql, /ComplaintID = \? AND CitizenID = \?/);
        assert.deepEqual(params, [99, 8]);
        return [[]];
      }
      if (sql.startsWith('DELETE FROM ApiSessions WHERE TokenHash')) {
        assert.equal(params[0], tokenHash);
        tokenHash = undefined;
        return [{}];
      }
      assert.fail(sql);
    },
  };
  const call = await start(t, db);
  const json = (body, options = {}) => ({
    method: 'POST',
    body: JSON.stringify(body),
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  assert.equal((await call('/api/complaints')).status, 401);
  assert.equal((await call('/api/auth/login', json({ email: 'test@example.com', password: 'wrong' }))).status, 401);
  const login = await call('/api/auth/login', json({ email: 'test@example.com', password }));
  assert.equal(login.status, 200);
  const { token } = await login.json();
  assert.notEqual(token, tokenHash);
  const headers = { Authorization: 'Bearer ' + token };
  assert.equal((await call('/api/auth/me', { headers })).status, 200);
  const created = await call('/api/complaints', json({
    complaintId: 12, complaintText: 'Street light', citizenId: 9, workerId: 3, status: 'Closed',
  }, { headers }));
  assert.equal(created.status, 201);
  assert.equal(created.headers.get('location'), '/api/complaints/12');
  assert.equal((await call('/api/complaints/99', { headers })).status, 404);
  assert.equal((await call('/api/complaints/12', { method: 'DELETE', headers })).status, 403);
  assert.equal((await call('/api/stats/category-volume', { headers })).status, 403);
  assert.equal((await call('/api/auth/logout', { method: 'POST', headers })).status, 200);
  assert.equal((await call('/api/auth/me', { headers })).status, 401);
});

test('worker can complete only their assigned repair', async t => {
  const db = {
    async execute(sql, params) {
      if (sql.startsWith('SELECT u.UserID')) return [[{ Usertype: 'WORKER', WorkerID: 9 }]];
      assert.match(sql, /WHERE RepairID = \? AND WorkerID = \?/);
      assert.equal(params[2], 9);
      return [{ affectedRows: params[1] === 11 ? 1 : 0 }];
    },
  };
  const call = await start(t, db);
  const options = {
    method: 'PATCH',
    body: JSON.stringify({ status: 'Completed' }),
    headers: { Authorization: 'Bearer ' + 'x'.repeat(43), 'Content-Type': 'application/json' },
  };
  assert.equal((await call('/api/repairs/11', options)).status, 200);
  assert.equal((await call('/api/repairs/12', options)).status, 404);
});

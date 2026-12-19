import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import { initializeDatabase } from '../scripts/setup-db.js';
import { createApi } from '../src/api.js';
import { createDatabase } from '../src/db.js';
import { createEmployee } from '../src/workspace-people.js';

const connection = process.env.SMARTCITY_TEST_DATABASE_URL;

test('workspace persists account, complaint, assignment, repair, and analytics in MySQL', {
  skip: !connection && 'Set SMARTCITY_TEST_DATABASE_URL to a disposable database',
}, async t => {
  const db = await createDatabase(connection);
  t.after(() => db.end());
  await initializeDatabase(db);
  await initializeDatabase(db);

  const suffix = randomBytes(5).toString('hex');
  const password = randomBytes(18).toString('base64url');
  const account = role => ({ Username: role + suffix, Email: role + suffix + '@example.test', password });
  const employee = account('employee');
  const worker = account('worker');
  const citizen = account('citizen');
  const stranger = account('other');
  const employeeId = await createEmployee(db, {
    ...employee, FirstName: 'Test', LastName: 'Employee', HireDate: '2024-01-01',
  });

  await db.execute('INSERT INTO SystemAdmins (UserID) VALUES (?)', [employeeId]);

  const api = createApi(db);
  api.listen(0, '127.0.0.1');
  await once(api, 'listening');
  t.after(() => new Promise(resolve => api.close(resolve)));
  const base = `http://127.0.0.1:${api.address().port}`;
  const workspace = base + '/api/workspace';
  const send = async (path, status, { method = 'GET', body, cookie, origin } = {}) => {
    const response = await fetch(workspace + path, {
      method,
      headers: {
        ...(cookie ? { Cookie: cookie } : {}),
        ...(origin ? { Origin: origin } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = status === 204 && response.status === 204 ? null : await response.json();
    assert.equal(response.status, status, `${method} ${path}: ${JSON.stringify(data)}`);
    return { data, cookie: response.headers.get('set-cookie')?.split(';', 1)[0], headers: response.headers };
  };
  const login = input => send('/auth/login', 200, { method: 'POST', body: { email: input.Email, password } });
  const register = input => send('/auth/register', 201, {
    method: 'POST',
    body: { ...input, FirstName: 'Test', LastName: 'Citizen', DateOfBirth: '2000-01-01' },
  });

  assert.equal((await fetch(base + '/api/ready')).status, 200);
  const operator = await login(employee);
  assert.equal(operator.data.user.UserID, employeeId);
  assert.equal(operator.data.role, 'EMPLOYEE');
  assert.match(operator.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
  const resident = await register(citizen);
  const otherResident = await register(stranger);
  assert.equal(resident.data.profile.DateOfBirth, '2000-01-01');
  assert.equal(resident.data.role, 'CITIZEN');
  assert.equal(Object.hasOwn(resident.data.user, 'PasswordHash'), false);

  const { data: workerUser } = await send('/users', 201, {
    method: 'POST', cookie: operator.cookie,
    body: { ...worker, Usertype: 'WORKER', profile: {
      FirstName: 'Test', LastName: 'Worker', HireDate: '2024-01-02', Specialization: 'ELECTRICIAN',
    } },
  });
  const technician = await login(worker);
  assert.equal(technician.data.user.UserID, workerUser.UserID);
  const { data: category } = await send('/categories', 201, {
    method: 'POST', cookie: operator.cookie,
    body: { CategoryName: 'Test lighting ' + suffix, Description: 'Smoke-test records' },
  });
  const description = 'Streetlight out near the school ' + suffix;
  const { data: complaint } = await send('/complaints', 201, {
    method: 'POST', cookie: resident.cookie,
    body: { ComplaintText: description, CategoryIDs: [category.CategoryID] },
  });
  const complaintPath = '/complaints/' + complaint.ComplaintID;
  assert.equal(complaint.CitizenID, resident.data.profile.CitizenID);
  const { data: categories } = await send('/complaint-categories', 200, { cookie: resident.cookie });
  assert.ok(categories.items.some(link => link.ComplaintID === complaint.ComplaintID &&
    link.CategoryID === category.CategoryID));
  await send(complaintPath, 404, { cookie: otherResident.cookie });
  await send(complaintPath, 403, {
    method: 'PATCH', cookie: resident.cookie, origin: 'https://other.example.test',
    body: { ComplaintText: description },
  });
  const { data: complaintList } = await send('/complaints', 200, { cookie: resident.cookie });
  assert.deepEqual(complaintList.items.map(row => row.ComplaintID), [complaint.ComplaintID]);
  await send(complaintPath, 200, {
    method: 'PATCH', cookie: operator.cookie,
    body: { ComplaintText: description, WorkerID: technician.data.profile.WorkerID, Status: 'In Progress' },
  });
  const { data: repair } = await send('/repairs', 201, {
    method: 'POST', cookie: operator.cookie,
    body: { ComplaintID: complaint.ComplaintID, WorkerID: technician.data.profile.WorkerID,
      RepairDescription: 'Replace the streetlight', Status: 'Pending' },
  });
  const repairPath = '/repairs/' + repair.RepairID;
  for (const status of ['In Progress', 'Completed']) {
    const { data } = await send(repairPath, 200, {
      method: 'PATCH', cookie: technician.cookie, body: { Status: status },
    });
    assert.equal(data.Status, status);
  }
  const { data: repairs } = await send(complaintPath + '/repairs', 200, { cookie: resident.cookie });
  assert.equal(repairs[0].RepairID, repair.RepairID);
  assert.equal(repairs[0].Status, 'Completed');
  const { data: overview } = await send('/analytics/overview', 200, { cookie: operator.cookie });
  assert.ok(overview.categories.some(row => row.name === category.CategoryName && row.value === 1));
  assert.ok(overview.completed >= 1);
  await send('/analytics/overview', 403, { cookie: technician.cookie });
  await send('/auth/logout', 204, { method: 'POST', cookie: resident.cookie });
  await send('/auth/me', 401, { cookie: resident.cookie });
  const residentAgain = await login(citizen);
  const { data: persisted } = await send(complaintPath, 200, { cookie: residentAgain.cookie });
  assert.equal(persisted.ComplaintText, description);
  const [[saved]] = await db.execute('SELECT Status FROM Repairs WHERE RepairID = ?', [repair.RepairID]);
  assert.equal(saved.Status, 'Completed');
});

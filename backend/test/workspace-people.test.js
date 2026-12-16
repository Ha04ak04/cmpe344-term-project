import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import test from 'node:test';
import { registerCitizen, sessionForUser, workspacePeopleResponse } from '../src/workspace-people.js';

const employee = { UserID: 9, Usertype: 'EMPLOYEE' };
const citizen = { UserID: 12, Usertype: 'CITIZEN' };
const identity = {
  UserID: citizen.UserID,
  Username: 'resident',
  Email: 'resident@example.com',
  CreatedAt: null,
  UpdatedAt: null,
  Usertype: 'CITIZEN',
};
const profile = {
  CitizenID: 21,
  UserID: citizen.UserID,
  FirstName: 'Ada',
  LastName: 'Yılmaz',
  DateOfBirth: '1984-05-01',
  Address: null,
  PhoneNumber: null,
};

function request(method, body) {
  return Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), {
    method,
    headers: { 'content-type': 'application/json' },
  });
}

test('people reads are scoped and the account routes exclude password hashes', async () => {
  const db = {
    async execute(sql, values) {
      assert.doesNotMatch(sql, /PasswordHash/i);
      if (sql.includes('LEFT JOIN Citizens')) {
        assert.deepEqual(values, [citizen.UserID]);
        return [[{ ...identity, ...profile, PasswordHash: 'secret' }]];
      }
      if (sql.includes('FROM Users')) {
        assert.match(sql, /WHERE UserID = \?/);
        assert.deepEqual(values, [citizen.UserID]);
        return [[identity]];
      }
      assert.match(sql, /WHERE CitizenID = \? AND UserID = \?/);
      assert.deepEqual(values, [99, citizen.UserID]);
      return [[]];
    },
  };
  assert.deepEqual(await workspacePeopleResponse({ method: 'GET' }, '/users', db, citizen),
    [200, { items: [identity], total: 1 }]);
  assert.deepEqual(await sessionForUser(db, citizen.UserID),
    { user: identity, profile, role: 'CITIZEN', is_admin: false, full_name: 'Ada Yılmaz' });
  await assert.rejects(workspacePeopleResponse({ method: 'GET' }, '/citizens/99', db, citizen), { status: 404 });
  await assert.rejects(workspacePeopleResponse({ method: 'PATCH' }, '/citizens/21', db, citizen), { status: 403 });
});

test('citizen registration creates the account and subtype together', async () => {
  const calls = [];
  const connection = {
    async beginTransaction() { calls.push('begin'); },
    async commit() { calls.push('commit'); },
    async rollback() { assert.fail('Unexpected rollback'); },
    release() { calls.push('release'); },
    async execute(sql, values) {
      if (sql.startsWith('INSERT INTO Users')) {
        calls.push('account');
        assert.equal(values[0], identity.Username);
        assert.equal(values[1], identity.Email);
        assert.match(values[2], /^scrypt\$[\da-f]{32}\$[\da-f]{128}$/);
        assert.equal(values[3], 'CITIZEN');
        return [{ insertId: identity.UserID }];
      }
      if (sql.startsWith('INSERT INTO Citizens')) {
        calls.push('profile');
        assert.deepEqual(values, [identity.UserID, 'Ada', 'Yılmaz', '1984-05-01', null, null]);
        return [{ insertId: profile.CitizenID }];
      }
      assert.doesNotMatch(sql, /PasswordHash/i);
      assert.deepEqual(values, [identity.UserID]);
      return [[identity]];
    },
  };
  const result = await registerCitizen({ getConnection: async () => connection }, {
    ...profile,
    Username: identity.Username,
    Email: identity.Email.toUpperCase(),
    password: 'testing-password-only',
  });
  assert.equal(result, identity.UserID);
  assert.deepEqual(calls, ['begin', 'account', 'profile', 'commit', 'release']);
});

test('an unsuccessful subtype write rolls back account creation', async () => {
  const calls = [];
  const connection = {
    async beginTransaction() { calls.push('begin'); },
    async commit() { assert.fail('Unexpected commit'); },
    async rollback() { calls.push('rollback'); },
    release() { calls.push('release'); },
    async execute(sql) {
      if (sql.startsWith('INSERT INTO Users')) return [{ insertId: identity.UserID }];
      assert.match(sql, /INSERT INTO Citizens/);
      throw new Error('test profile write failure');
    },
  };
  const input = {
    Username: identity.Username,
    Email: identity.Email,
    Usertype: 'CITIZEN',
    password: 'testing-password-only',
    profile,
  };
  await assert.rejects(workspacePeopleResponse(request('POST', input), '/users',
    { getConnection: async () => connection }, { ...employee, IsAdmin: 1 }), /test profile write failure/);
  assert.deepEqual(calls, ['begin', 'rollback', 'release']);
});

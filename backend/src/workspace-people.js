import { hashPassword } from './auth.js';
import { readJson, RequestError, validId } from './http.js';

const users = {
  table: 'Users',
  id: 'UserID',
  fields: ['UserID', 'Username', 'Email', 'CreatedAt', 'UpdatedAt', 'Usertype'],
};
const citizens = {
  table: 'Citizens',
  id: 'CitizenID',
  fields: ['CitizenID', 'UserID', 'FirstName', 'LastName', 'DateOfBirth', 'Address', 'PhoneNumber'],
  dateField: 'DateOfBirth',
};
const workers = {
  table: 'Workers',
  id: 'WorkerID',
  fields: ['WorkerID', 'UserID', 'FirstName', 'LastName', 'Department', 'HireDate', 'Specialization'],
  dateField: 'HireDate',
};
const employees = {
  table: 'Employees',
  id: 'EmployeeID',
  fields: ['EmployeeID', 'UserID', 'FirstName', 'LastName', 'Position', 'HireDate'],
  dateField: 'HireDate',
};
const resources = { users, citizens, workers, employees };
const profiles = { CITIZEN: citizens, WORKER: workers, EMPLOYEE: employees };
const specializations = new Set([
  'ELECTRICIAN', 'PLUMBER', 'ROAD MAINTENANCE', 'STREET LIGHT MAINTENANCE', 'GARBAGE COLLECTION',
]);

const missing = () => new RequestError(404, 'Record not found.');
const noProfile = () => new RequestError(403, 'Account profile unavailable.');
const methodNotAllowed = allow => [405, { error: 'Method not allowed' }, { Allow: allow }];

function projection(resource) {
  return resource.fields.map(field => field === resource.dateField
    ? `DATE_FORMAT(${field}, '%Y-%m-%d') AS ${field}`
    : field).join(', ');
}

async function first(db, sql, values) {
  const [[row]] = await db.execute(sql, values);
  return row;
}

function check(condition, message) {
  if (!condition) throw new RequestError(422, message);
}

function required(input, field, max) {
  const value = typeof input[field] === 'string' ? input[field].trim() : '';
  check(value && Array.from(value).length <= max, `Enter a valid ${field}.`);
  return value;
}

function optional(input, field, max) {
  const value = input[field];
  return value == null || value === '' ? null : required(input, field, max);
}

function dateValue(input, field) {
  const value = required(input, field, 10);
  const parsed = new Date(value + 'T00:00:00Z');
  check(
    /^[1-9]\d{3}-\d{2}-\d{2}$/.test(value) && Number.isFinite(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value,
    'Enter a valid date.',
  );
  return value;
}

function accountValues(input) {
  const username = required(input, 'Username', 50);
  const email = required(input, 'Email', 100).toLowerCase();
  check(email.length <= 100 && /^\S+@\S+\.\S+$/.test(email), 'Enter a valid username and email.');
  return [username, email];
}

function profileValues(resource, input) {
  check(input && typeof input === 'object' && !Array.isArray(input), 'Enter valid profile information.');
  const common = [required(input, 'FirstName', 50), required(input, 'LastName', 50)];
  if (resource === citizens) {
    return [...common, dateValue(input, 'DateOfBirth'), optional(input, 'Address', 255),
      optional(input, 'PhoneNumber', 15)];
  }
  const hireDate = dateValue(input, 'HireDate');
  if (resource === employees) return [...common, optional(input, 'Position', 50), hireDate];
  const specialization = optional(input, 'Specialization', 100);
  check(specialization === null || specializations.has(specialization), 'Select a valid specialization.');
  return [...common, optional(input, 'Department', 50), hireDate, specialization];
}

async function transaction(db, work) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    try {
      const result = await work(connection);
      await connection.commit();
      return result;
    } catch (error) {
      try {
        await connection.rollback();
      } catch {
        connection.destroy();
      }
      throw error;
    }
  } finally {
    connection.release();
  }
}

async function writeAccount(db, sql, values) {
  try {
    const [result] = await db.execute(sql, values);
    return result;
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new RequestError(409, 'This email is already in use.');
    throw error;
  }
}

async function updateProfile(db, resource, id, values) {
  const assignments = resource.fields.slice(2).map(field => `${field} = ?`).join(', ');
  await db.execute(`UPDATE ${resource.table} SET ${assignments} WHERE ${resource.id} = ?`, [...values, id]);
}

async function insertAccount(db, input, role, profile) {
  check(typeof role === 'string' && Object.hasOwn(profiles, role), 'Select a valid user type.');
  const resource = profiles[role];
  const identity = accountValues(input);
  const values = profileValues(resource, profile);
  const password = input.password;
  check(typeof password === 'string' && password.length >= 8 && password.length <= 256,
    'Use a password with 8 to 256 characters.');
  const passwordHash = await hashPassword(password);

  return transaction(db, async connection => {
    const result = await writeAccount(connection,
      'INSERT INTO Users (Username, Email, PasswordHash, Usertype) VALUES (?, ?, ?, ?)',
      [...identity, passwordHash, role]);
    const profileFields = resource.fields.slice(1);
    await connection.execute(
      `INSERT INTO ${resource.table} (${profileFields.join(', ')})
       VALUES (${profileFields.map(() => '?').join(', ')})`, [result.insertId, ...values]);
    return first(connection, `SELECT ${projection(users)} FROM Users WHERE UserID = ?`, [result.insertId]);
  });
}

export async function registerCitizen(db, input) {
  const user = await insertAccount(db, input, 'CITIZEN', input);
  return user.UserID;
}

export async function createEmployee(db, input) {
  const user = await insertAccount(db, input, 'EMPLOYEE', input);
  return user.UserID;
}

export async function sessionForUser(db, userId) {
  const row = await first(db, `
    SELECT u.UserID, u.Username, u.Email, u.CreatedAt, u.UpdatedAt, u.Usertype,
           EXISTS(SELECT 1 FROM SystemAdmins a WHERE a.UserID = u.UserID) AS IsAdmin,
           c.CitizenID, w.WorkerID, e.EmployeeID,
           COALESCE(c.FirstName, w.FirstName, e.FirstName) AS FirstName,
           COALESCE(c.LastName, w.LastName, e.LastName) AS LastName,
           DATE_FORMAT(c.DateOfBirth, '%Y-%m-%d') AS DateOfBirth,
           c.Address, c.PhoneNumber, w.Department,
           DATE_FORMAT(COALESCE(w.HireDate, e.HireDate), '%Y-%m-%d') AS HireDate,
           w.Specialization, e.Position
    FROM Users u
    LEFT JOIN Citizens c ON u.Usertype = 'CITIZEN' AND c.UserID = u.UserID
    LEFT JOIN Workers w ON u.Usertype = 'WORKER' AND w.UserID = u.UserID
    LEFT JOIN Employees e ON u.Usertype = 'EMPLOYEE' AND e.UserID = u.UserID
    WHERE u.UserID = ?`, [userId]);
  if (!row || !Object.hasOwn(profiles, row.Usertype)) return null;

  const role = row.Usertype;
  const resource = profiles[role];
  if (row[resource.id] == null) return null;
  const pick = fields => Object.fromEntries(fields.map(field => [field, row[field]]));
  return {
    user: pick(users.fields),
    profile: pick(resource.fields),
    role,
    is_admin: Boolean(row.IsAdmin),
    full_name: `${row.FirstName} ${row.LastName}`,
  };
}

async function changeOwnProfile(db, userId, input) {
  const identity = accountValues(input);
  return transaction(db, async connection => {
    const user = await first(connection, 'SELECT Usertype FROM Users WHERE UserID = ? FOR UPDATE', [userId]);
    if (!user || !Object.hasOwn(profiles, user.Usertype)) throw noProfile();
    const resource = profiles[user.Usertype];
    const values = profileValues(resource, input);
    const profile = await first(connection,
      `SELECT ${resource.id} FROM ${resource.table} WHERE UserID = ? FOR UPDATE`, [userId]);
    if (!profile) throw noProfile();
    await writeAccount(connection, 'UPDATE Users SET Username = ?, Email = ?, UpdatedAt = CURRENT_TIMESTAMP WHERE UserID = ?',
      [...identity, userId]);
    await updateProfile(connection, resource, profile[resource.id], values);
    return sessionForUser(connection, userId);
  });
}

async function changeRecord(db, resource, id, input) {
  const values = resource === users ? accountValues(input) : profileValues(resource, input);
  return transaction(db, async connection => {
    const row = await first(connection,
      `SELECT ${resource.id} FROM ${resource.table} WHERE ${resource.id} = ? FOR UPDATE`, [id]);
    if (!row) throw missing();
    if (resource === users) {
      await writeAccount(connection, 'UPDATE Users SET Username = ?, Email = ? WHERE UserID = ?', [...values, id]);
    } else {
      await updateProfile(connection, resource, id, values);
    }
    return first(connection, `SELECT ${projection(resource)} FROM ${resource.table} WHERE ${resource.id} = ?`, [id]);
  });
}

async function deleteUser(db, id, actingId) {
  check(id !== actingId, 'You cannot delete your own account.');
  try {
    await transaction(db, async connection => {
      const user = await first(connection, 'SELECT Usertype FROM Users WHERE UserID = ? FOR UPDATE', [id]);
      if (!user) throw missing();
      if (Object.hasOwn(profiles, user.Usertype)) {
        const profile = profiles[user.Usertype];
        await connection.execute(`DELETE FROM ${profile.table} WHERE UserID = ?`, [id]);
      }
      await connection.execute('DELETE FROM Users WHERE UserID = ?', [id]);
    });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
      throw new RequestError(422, 'This account profile is used by complaints or repairs.');
    }
    throw error;
  }
}

async function readRecord(db, resource, id, user) {
  const predicates = [];
  const values = [];
  if (id !== null) {
    predicates.push(`${resource.id} = ?`);
    values.push(id);
  }
  if (user.Usertype !== 'EMPLOYEE') {
    predicates.push('UserID = ?');
    values.push(user.UserID);
  }
  const scope = predicates.length ? ' WHERE ' + predicates.join(' AND ') : '';
  const [rows] = await db.execute(
    `SELECT ${projection(resource)} FROM ${resource.table}${scope} ORDER BY ${resource.id}`, values);
  if (id === null) return [200, { items: rows, total: rows.length }];
  if (!rows[0]) throw missing();
  return [200, rows[0]];
}

export async function workspacePeopleResponse(request, path, db, user) {
  const method = request.method;
  if (path === '/auth/me') {
    if (method === 'GET') return [200, await sessionForUser(db, user.UserID)];
    if (method === 'PATCH') return [200, await changeOwnProfile(db, user.UserID, await readJson(request))];
    return methodNotAllowed('GET, PATCH');
  }

  const match = /^\/(users|citizens|workers|employees)(?:\/(\d+))?$/.exec(path);
  if (!match) return null;
  const resource = resources[match[1]];
  const id = match[2] === undefined ? null : Number(match[2]);
  if (id !== null && !validId(id)) throw new RequestError(400, 'Invalid record ID.');
  if (method === 'GET') return readRecord(db, resource, id, user);

  const allow = id === null ? (resource === users ? 'GET, POST' : 'GET')
    : (resource === users ? 'GET, PATCH, DELETE' : 'GET, PATCH');
  if (!allow.split(', ').includes(method)) return methodNotAllowed(allow);
  if (user.Usertype !== 'EMPLOYEE') throw new RequestError(403, 'Management access is required.');

  if ((resource === employees || resource === users) && !user.IsAdmin) {
    throw new RequestError(403, 'Administrator access is required.');
  }

  if (method === 'POST') {
    const input = await readJson(request);
    const account = await insertAccount(db, input, input.Usertype, input.profile);
    return [201, account, { Location: `/api/workspace/users/${account.UserID}` }];
  }
  if (method === 'PATCH') return [200, await changeRecord(db, resource, id, await readJson(request))];
  await deleteUser(db, id, user.UserID);
  return [204, null];
}

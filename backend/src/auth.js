import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { readJson } from './http.js';

const derive = promisify(scrypt);
const dummyHash = 'scrypt$' + '00'.repeat(16) + '$' + '00'.repeat(64);
const digest = token => createHash('sha256').update(token).digest('hex');

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, 64);
  return 'scrypt$' + salt.toString('hex') + '$' + key.toString('hex');
}

async function verifyPassword(password, hash) {
  const valid = /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(hash ?? '');
  const [, salt, key] = (valid ? hash : dummyHash).split('$');
  const actual = await derive(password, Buffer.from(salt, 'hex'), 64);
  return timingSafeEqual(actual, Buffer.from(key, 'hex')) && valid;
}

const activeLogins = new Map();

export function authRateLimit(request) {
  const address = request.socket.remoteAddress;
  const now = Date.now();
  for (const [key, limit] of activeLogins) {
    if (limit.expiresAt <= now) activeLogins.delete(key);
  }
  const limit = activeLogins.get(address) ?? { count: 0, expiresAt: now + 60_000 };
  if (limit.count >= 20 || (!activeLogins.has(address) && activeLogins.size >= 4096)) {
    return [429, { error: 'Too many sign-in requests' }, { 'Retry-After': '60' }];
  }
  limit.count += 1;
  activeLogins.set(address, limit);
  return null;
}

export async function login(request, db, credentials) {
  const { email, password } = credentials ?? await readJson(request);
  if (typeof email !== 'string' || !email.trim() || email.length > 100 ||
      typeof password !== 'string' || !password || password.length > 256) {
    return [400, { error: 'Valid email and password are required' }];
  }
  const limited = authRateLimit(request);
  if (limited) return limited;

  const [[user]] = await db.execute('SELECT UserID, PasswordHash FROM Users WHERE Email = ?', [email.trim()]);
  if (!(await verifyPassword(password, user?.PasswordHash))) {
    return [401, { error: 'Invalid email or password' }];
  }

  const token = await issueSession(db, user.UserID, user.PasswordHash);
  if (!token) return [401, { error: 'Invalid email or password' }];
  return [200, { token, tokenType: 'Bearer', expiresIn: 28800 }];
}

export async function issueSession(db, userId, passwordHash) {
  const token = randomBytes(32).toString('base64url');
  await db.execute('DELETE FROM ApiSessions WHERE UserID = ? AND ExpiresAt <= CURRENT_TIMESTAMP', [userId]);
  const verifyHash = passwordHash !== undefined;
  const [created] = await db.execute(
    `INSERT INTO ApiSessions (TokenHash, UserID, ExpiresAt)
     SELECT ?, UserID, CURRENT_TIMESTAMP + INTERVAL 8 HOUR
     FROM Users WHERE UserID = ?` + (verifyHash ? ' AND BINARY PasswordHash = ?' : ''),
    verifyHash ? [digest(token), userId, passwordHash] : [digest(token), userId],
  );
  return created.affectedRows ? token : null;
}

export async function authenticate(request, db, sessionToken) {
  const bearer = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(request.headers.authorization ?? '')?.[1];
  const token = sessionToken ?? bearer;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const tokenHash = digest(token);
  const [[user]] = await db.execute(
    `SELECT u.UserID, u.Username, u.Email, u.Usertype, c.CitizenID, w.WorkerID, e.EmployeeID,
            EXISTS(SELECT 1 FROM SystemAdmins a WHERE a.UserID = u.UserID) AS IsAdmin
     FROM ApiSessions s JOIN Users u ON u.UserID = s.UserID
     LEFT JOIN Citizens c ON c.UserID = u.UserID
     LEFT JOIN Workers w ON w.UserID = u.UserID
     LEFT JOIN Employees e ON e.UserID = u.UserID
     WHERE s.TokenHash = ? AND s.ExpiresAt > CURRENT_TIMESTAMP`, [tokenHash],
  );
  return user ? { user, tokenHash } : null;
}

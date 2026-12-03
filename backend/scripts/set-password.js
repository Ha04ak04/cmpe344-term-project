import { createInterface } from 'node:readline';
import { hashPassword } from '../src/auth.js';
import { createDatabase } from '../src/db.js';

const email = process.argv[2]?.trim();
if (!email || !process.env.DATABASE_URL || process.stdin.isTTY) {
  console.error('Supply an existing user email, DATABASE_URL, and one password line via stdin.');
  process.exitCode = 1;
} else {
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
  let database;
  try {
    const { value: password } = await input[Symbol.asyncIterator]().next();
    input.close();
    if (!password || password.length < 12 || password.length > 256) {
      throw new Error('Password must contain 12–256 characters.');
    }

    database = await createDatabase(process.env.DATABASE_URL);
    const connection = await database.getConnection();
    try {
      const passwordHash = await hashPassword(password);
      await connection.beginTransaction();
      const [[user]] = await connection.execute('SELECT UserID FROM Users WHERE Email = ? FOR UPDATE', [email]);
      if (!user) throw new Error('User email was not found.');
      await connection.execute('UPDATE Users SET PasswordHash = ? WHERE UserID = ?', [passwordHash, user.UserID]);
      await connection.execute('DELETE FROM ApiSessions WHERE UserID = ?', [user.UserID]);
      await connection.commit();
      console.log('Password updated and existing sessions revoked.');
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error(error.code ? 'Database operation failed: ' + error.code : error.message);
    process.exitCode = 1;
  } finally {
    input.close();
    await database?.end();
    process.stdin.destroy();
  }
}

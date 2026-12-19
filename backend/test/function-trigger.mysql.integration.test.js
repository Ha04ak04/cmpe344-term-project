import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import test from 'node:test';
import { createDatabase } from '../src/db.js';
import { initializeDatabase } from '../scripts/setup-db.js';

const url = process.env.SMARTCITY_TEST_DATABASE_URL;
test('function counts citizen complaints and trigger logs only status changes', {
  skip: !url && 'Set SMARTCITY_TEST_DATABASE_URL to a disposable database',
}, async () => {
  const db = await createDatabase(url);
  try {
    await initializeDatabase(db);
    await initializeDatabase(db);
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const email = `db-test-${randomBytes(8).toString('hex')}@example.test`;
      const [u] = await conn.execute("INSERT INTO Users (Username, PasswordHash, Email, Usertype) VALUES (?, ?, ?, 'CITIZEN')", ['test', 'disabled', email]);
      const [c] = await conn.execute("INSERT INTO Citizens (UserID, FirstName, LastName, DateOfBirth) VALUES (?, 'Test', 'Citizen', '2000-01-01')", [u.insertId]);
      const [item] = await conn.execute("INSERT INTO Complaints (CitizenID, ComplaintText, Status) VALUES (?, 'Test complaint', 'Pending')", [c.insertId]);
      const [[count]] = await conn.execute('SELECT count_citizen_complaints(?) AS total, count_citizen_complaints(?) AS other', [c.insertId, 0]);
      assert.equal(Number(count.total), 1);
      assert.equal(Number(count.other), 0);
      await conn.execute("UPDATE Complaints SET Status = 'Pending' WHERE ComplaintID = ?", [item.insertId]);
      await conn.execute("UPDATE Complaints SET Status = 'In Progress' WHERE ComplaintID = ?", [item.insertId]);
      await conn.execute('UPDATE Complaints SET Status = NULL WHERE ComplaintID = ?', [item.insertId]);
      const [history] = await conn.execute('SELECT OldStatus, NewStatus FROM ComplaintStatusHistory WHERE ComplaintID = ? ORDER BY HistoryID', [item.insertId]);
      assert.deepEqual(history.map(x => [x.OldStatus, x.NewStatus]), [['Pending', 'In Progress'], ['In Progress', null]]);
    } finally {
      await conn.rollback();
      conn.release();
    }
  } finally { await db.end(); }
});

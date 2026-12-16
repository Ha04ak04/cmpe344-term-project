import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createDatabase } from '../src/db.js';

const schemaFiles = ['001_schema.mysql.sql', '002_api_sessions.mysql.sql', '003_system_admins.mysql.sql'];
const generatedIds = [
  'Users.UserID', 'Citizens.CitizenID', 'Workers.WorkerID', 'Employees.EmployeeID',
  'Complaints.ComplaintID', 'Categories.CategoryID', 'Repairs.RepairID',
];

export async function initializeDatabase(db) {
  for (const file of schemaFiles) {
    const sql = await readFile(new URL('../sql/' + file, import.meta.url), 'utf8');
    const statements = sql.replace(/^--.*$/gm, '').split(';').map(statement => statement.trim()).filter(Boolean);
    for (const statement of statements) await db.query(statement);
  }

  const [columns] = await db.execute(
    `SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND EXTRA = 'auto_increment'`,
  );
  const configured = new Set(columns.map(column => (column.tableName + '.' + column.columnName).toLowerCase()));
  const missing = generatedIds.filter(name => !configured.has(name.toLowerCase()));
  if (missing.length) {
    throw new Error('The selected database has an older schema without generated IDs for ' +
      missing.join(', ') + '. Initialize a new database or migrate those tables first.');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  let database;
  try {
    database = await createDatabase(process.env.DATABASE_URL);
    if (!database) throw new Error('Set DATABASE_URL before initializing MySQL.');
    await initializeDatabase(database);
    console.log('The SmartCity MySQL schema is ready.');
  } catch (error) {
    console.error('Database setup failed:', error.code ?? error.message);
    process.exitCode = 1;
  } finally {
    await database?.end();
  }
}

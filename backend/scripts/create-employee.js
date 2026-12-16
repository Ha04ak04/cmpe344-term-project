import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { createDatabase } from '../src/db.js';
import { RequestError } from '../src/http.js';
import { createEmployee } from '../src/workspace-people.js';

export { createEmployee };

function localDate(date = new Date()) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return [year, month, day].join('-');
}

async function readPassword() {
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
  try {
    const { value } = await lines[Symbol.asyncIterator]().next();
    return value;
  } finally {
    lines.close();
    process.stdin.destroy();
  }
}

async function main(args) {
  if (args.length < 4 || args.length > 5 || process.stdin.isTTY) {
    console.error('Usage: provide email, username, first name, last name, and optional hire date (YYYY-MM-DD). Pipe one password line via stdin.');
    process.exitCode = 1;
    return;
  }
  if (!process.env.DATABASE_URL) {
    console.error('Set DATABASE_URL before creating an employee.');
    process.exitCode = 1;
    return;
  }

  const [Email, Username, FirstName, LastName, HireDate = localDate()] = args;
  try {
    const password = await readPassword();
    const db = await createDatabase(process.env.DATABASE_URL);
    try {
      const userId = await createEmployee(db, { Email, Username, FirstName, LastName, HireDate, password });
      console.log('Employee account created with user ID ' + userId + '.');
    } finally {
      await db.end();
    }
  } catch (error) {
    if (error instanceof RequestError) console.error(error.message);
    else console.error('Could not create the employee account. Check the database connection and schema.');
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(process.argv.slice(2));
}

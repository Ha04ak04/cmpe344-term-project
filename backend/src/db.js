export async function createDatabase(connectionString) {
  if (!connectionString) return null;

  const url = new URL(connectionString);
  if (url.protocol !== 'mysql:') {
    throw new Error('DATABASE_URL must start with mysql://');
  }

  const { default: mysql } = await import('mysql2/promise');
  return mysql.createPool(connectionString);
}

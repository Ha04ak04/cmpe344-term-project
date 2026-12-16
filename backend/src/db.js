export async function createDatabase(connectionString) {
  if (!connectionString) return null;

  const url = URL.canParse(connectionString) ? new URL(connectionString) : null;
  if (url?.protocol !== 'mysql:' || !url.hostname || url.pathname.length < 2) {
    throw new Error('DATABASE_URL must start with mysql://');
  }

  const { default: mysql } = await import('mysql2/promise');
  const ca = process.env.DATABASE_TLS_CA?.replaceAll('\\n', '\n');
  const ssl = ca || process.env.DATABASE_TLS === 'true'
    ? { rejectUnauthorized: true, ...(ca ? { ca } : {}) }
    : undefined;
  return mysql.createPool({
    uri: connectionString,
    connectionLimit: 8,
    connectTimeout: 10_000,
    dateStrings: ['DATE'],
    timezone: 'Z',
    ...(ssl ? { ssl } : {}),
  });
}

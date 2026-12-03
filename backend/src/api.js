import { createServer } from 'node:http';
import { authenticate, login } from './auth.js';
import { RequestError } from './http.js';
import { municipalResponse } from './municipal.js';
import { operationsResponse } from './operations.js';

async function route(request, db) {
  const path = request.url.split('?', 1)[0];
  const method = request.method;
  if (path === '/api/health' || path === '/api/ready') {
    if (method !== 'GET') return [405, { error: 'Method not allowed' }, { Allow: 'GET' }];
    if (path === '/api/health') return [200, { status: 'ok' }];
    if (!db) return [503, { status: 'database_not_configured' }];
    try {
      await db.query('SELECT 1');
      return [200, { status: 'ready' }];
    } catch {
      return [503, { status: 'database_unavailable' }];
    }
  }

  if (!path.startsWith('/api/')) return [404, { error: 'Route not found' }];
  if (!db) return [503, { error: 'Database is not configured' }];
  if (path === '/api/auth/login') {
    if (method !== 'POST') return [405, { error: 'Method not allowed' }, { Allow: 'POST' }];
    return login(request, db);
  }

  const session = await authenticate(request, db);
  if (!session) return [401, { error: 'Sign-in required' }, { 'WWW-Authenticate': 'Bearer' }];
  const { user, tokenHash } = session;
  if (path === '/api/auth/me') {
    return method === 'GET' ? [200, user] : [405, { error: 'Method not allowed' }, { Allow: 'GET' }];
  }
  if (path === '/api/auth/logout') {
    if (method !== 'POST') return [405, { error: 'Method not allowed' }, { Allow: 'POST' }];
    await db.execute('DELETE FROM ApiSessions WHERE TokenHash = ?', [tokenHash]);
    return [200, { status: 'signed_out' }];
  }

  return (await municipalResponse(request, path, db, user)) ??
    (await operationsResponse(request, path, db, user)) ??
    [404, { error: 'Route not found' }];
}

export function createApi(database, frontendOrigin) {
  return createServer(async (request, response) => {
    const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' };
    const sameOrigin = frontendOrigin && request.headers.origin === frontendOrigin;
    if (sameOrigin) headers['Access-Control-Allow-Origin'] = frontendOrigin;
    if (request.method === 'OPTIONS' && sameOrigin) {
      response.writeHead(204, {
        ...headers,
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      });
      return response.end();
    }

    let result;
    try {
      result = await route(request, database);
    } catch (error) {
      if (error instanceof RequestError) result = [error.status, { error: error.message }];
      else if (['ER_NO_REFERENCED_ROW_2', 'ER_ROW_IS_REFERENCED_2', 'ER_DUP_ENTRY'].includes(error.code)) {
        result = [409, { error: 'Record conflicts with an existing or related record' }];
      } else {
        console.error('API request failed:', error.code ?? error.name);
        result = [500, { error: 'Request failed' }];
      }
    }

    const [status, body, extraHeaders] = result;
    response.writeHead(status, { ...headers, 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders });
    response.end(JSON.stringify(body));
  });
}

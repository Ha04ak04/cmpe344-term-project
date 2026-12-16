import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { authenticate, login } from './auth.js';
import { chatResponse } from './chat.js';
import { RequestError } from './http.js';
import { municipalResponse } from './municipal.js';
import { operationsResponse } from './operations.js';
import { workspaceResponse } from './workspace.js';

const chatAssets = new Map([
  ['/chat', ['index.html', 'text/html']],
  ['/chat/', ['index.html', 'text/html']],
  ['/chat/chat.css', ['chat.css', 'text/css']],
  ['/chat/chat.js', ['chat.js', 'text/javascript']],
]);
const chatPolicy = "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'";

async function route(request, db, frontend, frontendOrigin) {
  const path = request.url.split('?', 1)[0];
  const method = request.method;
  const asset = chatAssets.get(path);
  if (asset) {
    if (method !== 'GET' && method !== 'HEAD') {
      return [405, { error: 'Method not allowed' }, { Allow: 'GET, HEAD' }];
    }
    const [file, mediaType] = asset;
    const content = await readFile(new URL('../public/chat/' + file, import.meta.url));
    return [200, content, {
      'Content-Type': mediaType + '; charset=utf-8',
      'Content-Security-Policy': chatPolicy,
    }];
  }
  if (path === '/api/chat') return chatResponse(request);
  if (path === '/api/health' || path === '/api/ready') {
    if (method !== 'GET') return [405, { error: 'Method not allowed' }, { Allow: 'GET' }];
    if (path === '/api/health') return [200, { status: 'ok' }];
    if (!db) return [503, { status: 'database_not_configured' }];
    try {
      await db.query('SELECT 1 FROM ApiSessions LIMIT 1');
      return [200, { status: 'ready' }];
    } catch {
      return [503, { status: 'database_unavailable' }];
    }
  }

  if (!path.startsWith('/api/')) {
    const result = path === '/api' || path.startsWith('/chat/') ? null : await frontend?.(path, method);
    return result ?? [404, { error: 'Route not found' }];
  }
  if (!db) return [503, { error: 'Database is not configured' }];
  if (path.startsWith('/api/workspace/')) return workspaceResponse(request, path, db, frontendOrigin);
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

export function createApi(database, frontendOrigin, frontend) {
  return createServer(async (request, response) => {
    const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' };
    const sameOrigin = frontendOrigin && request.headers.origin === frontendOrigin;
    if (sameOrigin) {
      headers['Access-Control-Allow-Origin'] = frontendOrigin;
      headers['Access-Control-Allow-Credentials'] = 'true';
    }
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
      result = await route(request, database, frontend, frontendOrigin);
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
    response.end(status === 204 ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body));
  });
}

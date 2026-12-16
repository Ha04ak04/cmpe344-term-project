import { teamReportsResponse } from './team-reports.js';
import { authRateLimit, authenticate, issueSession, login } from './auth.js';
import { readJson, RequestError } from './http.js';
import { registerCitizen, sessionForUser, workspacePeopleResponse } from './workspace-people.js';
import { workspaceItemsResponse } from './workspace-items.js';
import { workspaceAnalyticsResponse } from './workspace-analytics.js';

const cookieName = 'smartcity_session';
const cookiePath = '/api/workspace';
const sessionLifetime = 28_800;

function sessionCookie(token, lifetime) {
  const secure = process.env.RENDER === 'true' || process.env.SESSION_COOKIE_SECURE === 'true';
  return [
    cookieName + '=' + token,
    'Path=' + cookiePath,
    'HttpOnly',
    'SameSite=Lax',
    ...(secure ? ['Secure'] : []),
    ...(lifetime === undefined ? [] : ['Max-Age=' + lifetime]),
  ].join('; ');
}

function readCookie(request) {
  for (const cookie of (request.headers.cookie ?? '').split(';')) {
    const [key, value] = cookie.trim().split('=', 2);
    if (key === cookieName) return value;
  }
}

function verifyOrigin(request, frontendOrigin) {
  const origin = request.headers.origin;
  if (!origin || origin === frontendOrigin || origin === process.env.RENDER_EXTERNAL_URL) return;
  const valid = URL.canParse(origin) && new URL(origin).host === request.headers.host;
  if (!valid) throw new RequestError(403, 'Request origin is not allowed.');
}

export async function workspaceResponse(request, path, db, frontendOrigin) {
  const method = request.method;
  const route = path.slice(cookiePath.length);
  if (method !== 'GET' && method !== 'HEAD') verifyOrigin(request, frontendOrigin);

  if (route === '/auth/login' || route === '/auth/register') {
    if (method !== 'POST') return [405, { error: 'Method not allowed' }, { Allow: 'POST' }];
    const input = await readJson(request);
    const registering = route === '/auth/register';
    let token;
    if (registering) {
      const limited = authRateLimit(request);
      if (limited) return limited;
      const userId = await registerCitizen(db, input);
      token = await issueSession(db, userId);
    } else {
      const result = await login(request, db, input);
      if (result[0] !== 200) return result;
      token = result[1].token;
    }

    const authenticated = await authenticate(request, db, token);
    const session = authenticated && await sessionForUser(db, authenticated.user.UserID);
    if (!session) throw new RequestError(403, 'Account profile unavailable.');
    return [registering ? 201 : 200, session, {
      'Set-Cookie': sessionCookie(token, input.remember === true ? sessionLifetime : undefined),
    }];
  }

  const authenticated = await authenticate(request, db, readCookie(request));
  if (route === '/auth/logout' && method === 'POST') {
    if (authenticated) await db.execute('DELETE FROM ApiSessions WHERE TokenHash = ?', [authenticated.tokenHash]);
    return [204, null, { 'Set-Cookie': sessionCookie('', 0) }];
  }
  if (!authenticated) return [401, { error: 'Sign in to continue.' }];

  const user = authenticated.user;
  if ((user.Usertype === 'CITIZEN' && !user.CitizenID) ||
      (user.Usertype === 'WORKER' && !user.WorkerID) ||
      (user.Usertype === 'EMPLOYEE' && !user.EmployeeID)) {
    throw new RequestError(403, 'Account profile unavailable.');
  }

  return (await teamReportsResponse(request, route, db, user)) ??
    (await workspacePeopleResponse(request, route, db, user)) ??
    (await workspaceItemsResponse(request, route, db, user)) ??
    (await workspaceAnalyticsResponse(request, route, db, user)) ??
    [404, { error: 'Route not found' }];
}

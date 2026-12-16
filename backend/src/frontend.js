import { readFile, realpath, stat } from 'node:fs/promises';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const mediaTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const pages = new Set([
  '/', '/login', '/register', '/profile', '/citizens', '/workers', '/employees',
  '/users', '/categories', '/analytics', '/performance', '/403',
]);
const recordsPage = /^\/(?:complaints|repairs)(?:\/(?:new|\d+(?:\/edit)?))?$/;
const defaultDirectory = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));

async function resolveFile(directory, file) {
  try {
    const absolute = await realpath(resolve(directory, file));
    const location = relative(directory, absolute);
    if (!location || location === '..' || location.startsWith('..' + sep) || isAbsolute(location)) return null;
    return (await stat(absolute)).isFile() ? absolute : null;
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
    throw error;
  }
}

export async function createFrontendHandler(directory = defaultDirectory) {
  let root;
  try {
    root = await realpath(directory);
    if (!await resolveFile(root, 'index.html')) throw new Error('index.html is missing');
  } catch (error) {
    throw new Error(`SERVE_FRONTEND=true requires a built frontend at ${directory}. Run npm run build in frontend first.`, { cause: error });
  }

  return async function frontendResponse(path, method) {
    let pathname;
    try {
      pathname = decodeURIComponent(path);
    } catch {
      return null;
    }
    if (!pathname.startsWith('/') || pathname.includes('//') || /[\\:\0]/.test(pathname) ||
        pathname.split('/').some(segment => segment.startsWith('.'))) return null;
    if (pathname === '/api' || pathname.startsWith('/api/') || pathname === '/chat' || pathname.startsWith('/chat/')) return null;

    const route = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
    const isPage = pages.has(route) || recordsPage.test(route);
    if (!isPage && pathname.endsWith('/')) return null;
    const file = isPage ? 'index.html' : pathname.slice(1);
    const extension = extname(file).toLowerCase();
    const mediaType = mediaTypes[extension];
    if (!mediaType) return null;
    if (method !== 'GET' && method !== 'HEAD') {
      return [405, { error: 'Method not allowed' }, { Allow: 'GET, HEAD' }];
    }

    const absolute = await resolveFile(root, file);
    if (!absolute) return null;
    const content = await readFile(absolute);
    return [200, content, {
      'Content-Type': mediaType,
      'Content-Length': content.byteLength,
      ...(extension !== '.html' ? { 'Cache-Control': 'public, max-age=3600' } : {}),
    }];
  };
}

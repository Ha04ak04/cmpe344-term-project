import { createApi } from './api.js';
import { createDatabase } from './db.js';
import { createFrontendHandler } from './frontend.js';

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';
const frontend = process.env.SERVE_FRONTEND === 'true' ? await createFrontendHandler() : undefined;
const database = await createDatabase(process.env.DATABASE_URL);
const server = createApi(database, process.env.FRONTEND_ORIGIN, frontend);

server.listen(port, host, () => {
  console.log(`CMPE344 backend listening on ${host}:${server.address().port}`);
});

function shutdown() {
  server.close(async () => {
    await database?.end();
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

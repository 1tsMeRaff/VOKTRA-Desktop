import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { loadServerConfig } from './config.js';
import { openDatabase } from './db/database.js';

const config = loadServerConfig();
const db = openDatabase(config.dbPath);
const app = createApp({ db, config });

const server = serve(
  {
    fetch: app.fetch,
    hostname: config.host,
    port: config.port,
  },
  (info) => {
    console.log(`[voktra-api] listening on http://${info.address}:${info.port}`);
  },
);

const shutdown = (): void => {
  server.close(() => {
    db.close();
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

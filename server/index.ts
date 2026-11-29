import { config } from './config';
import { openDb } from './db';
import { removeDemoData, seed } from './seed';
import { createApp } from './app';

const db = openDb(config.dbPath);
if (await seed(db)) console.log(`Seeded a fresh database at ${config.dbPath}`);
const removed = removeDemoData(db);
if (removed) console.log('Removed old demo data:', removed);

const server = createApp(db).listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}/api`);
});

const shutdown = () => { server.close(() => { db.close(); process.exit(0); }); };
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

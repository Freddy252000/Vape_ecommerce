import { rmSync } from 'node:fs';
import { config } from './config';
import { openDb } from './db';
import { seed } from './seed';

/** `npm run db:reset` — deletes the SQLite file and re-seeds the demo data. */
for (const suffix of ['', '-wal', '-shm']) rmSync(config.dbPath + suffix, { force: true });
const db = openDb(config.dbPath);
await seed(db);
db.close();
console.log(`Database reset: ${config.dbPath}`);

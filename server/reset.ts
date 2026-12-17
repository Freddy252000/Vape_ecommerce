import { rmSync } from 'node:fs';
import { config } from './config';
import { openDb } from './db';
import { applyAdminLogin, applyCompanyDetails, removeDemoData, seed } from './seed';

/** `npm run db:reset` — deletes the SQLite file and re-creates the catalogue and admin account. */
for (const suffix of ['', '-wal', '-shm']) rmSync(config.dbPath + suffix, { force: true });
const db = openDb(config.dbPath);
await seed(db);
removeDemoData(db);
applyCompanyDetails(db);
applyAdminLogin(db);
db.close();
console.log(`Database reset: ${config.dbPath}`);

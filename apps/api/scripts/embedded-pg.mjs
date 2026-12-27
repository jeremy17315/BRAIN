import EmbeddedPostgres from 'embedded-postgres';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve(process.cwd(), '.pg-embedded');
mkdirSync(dataDir, { recursive: true });

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  port: 5433,
  user: 'postgres',
  password: 'password',
  persistent: true,
});

const DB = 'brain';

async function main() {
  console.log('[embedded-pg] initialise...');
  await pg.initialise();
  console.log('[embedded-pg] start...');
  await pg.start();
  console.log('[embedded-pg] create database', DB);
  await pg.createDatabase(DB);
  console.log('[embedded-pg] ready on port 5433, db', DB);
  // Keep the process (and the postgres child) alive.
  setInterval(() => {}, 1 << 30);
}

main().catch((err) => {
  console.error('[embedded-pg] failed:', err);
  process.exit(1);
});

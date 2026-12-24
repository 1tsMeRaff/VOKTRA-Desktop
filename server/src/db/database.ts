import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { MIGRATIONS } from './migrations/001_initial.js';

export type VoktraDatabase = DatabaseSync;

export function runInTransaction<T>(db: VoktraDatabase, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    db.exec('COMMIT;');
    return result;
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }
}

export function openDatabase(dbPath: string): VoktraDatabase {
  if (dbPath !== ':memory:') {
    mkdirSync(dirname(dbPath), { recursive: true, mode: 0o750 });
  }

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const checkApplied = db.prepare('SELECT 1 FROM schema_migrations WHERE id = ?');
  const markApplied = db.prepare('INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)');

  for (const migration of MIGRATIONS) {
    const existing = checkApplied.get(migration.id);
    if (!existing) {
      runInTransaction(db, () => {
        db.exec(migration.sql);
        markApplied.run(migration.id, new Date().toISOString());
      });
    }
  }

  return db;
}

export function checkDatabaseHealth(db: VoktraDatabase): boolean {
  const row = db.prepare('SELECT 1 AS ok').get() as { ok?: number } | undefined;
  return row?.ok === 1;
}

import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { dbPath } from '$lib/server/config';
import { ensureStorageDirs } from '$lib/server/storage';
import { runMigrations } from './migrate';
import * as schema from './schema';

mkdirSync(dirname(dbPath), { recursive: true });
ensureStorageDirs();

const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

export const db = drizzle(sqlite, { schema });

runMigrations(db, sqlite);

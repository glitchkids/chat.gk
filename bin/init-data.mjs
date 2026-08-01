#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

function resolveDataDir() {
	if (process.env.CHAT_GK_DATA?.trim()) {
		return process.env.CHAT_GK_DATA.trim();
	}
	return join(homedir(), '.chat.gk');
}

function resolveDbPath(dataDir) {
	const raw = process.env.DATABASE_URL?.trim() ?? join(dataDir, 'app.db');
	return raw.replace(/^file:/, '');
}

function hasMigrationJournal(sqlite) {
	const row = sqlite
		.prepare(
			"SELECT name FROM sqlite_master WHERE type = 'table' AND name = '__drizzle_migrations'"
		)
		.get();
	return Boolean(row);
}

function schemaAlreadyApplied(sqlite) {
	const row = sqlite
		.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'messages'")
		.get();
	return Boolean(row);
}

function readJournal(folder) {
	return JSON.parse(readFileSync(join(folder, 'meta/_journal.json'), 'utf8'));
}

function migrationHash(folder, tag) {
	const query = readFileSync(join(folder, `${tag}.sql`), 'utf8');
	return createHash('sha256').update(query).digest('hex');
}

function bootstrapLegacyMigrations(sqlite, folder) {
	if (hasMigrationJournal(sqlite) || !schemaAlreadyApplied(sqlite)) {
		return;
	}

	const journal = readJournal(folder);
	const initial = journal.entries?.[0];
	if (!initial) return;

	sqlite.exec(`
		CREATE TABLE IF NOT EXISTS "__drizzle_migrations" (
			id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
			hash text NOT NULL,
			created_at numeric
		);
	`);

	sqlite
		.prepare('INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)')
		.run(migrationHash(folder, initial.tag), initial.when);
}

function runDatabaseMigrations(dbPath, migrationsFolder) {
	const journalPath = join(migrationsFolder, 'meta/_journal.json');
	if (!existsSync(journalPath)) {
		throw new Error(
			`Migrations Drizzle introuvables dans ${migrationsFolder}. Réinstallez chat.gk.`
		);
	}

	const sqlite = new Database(dbPath);
	sqlite.pragma('journal_mode = WAL');
	sqlite.pragma('foreign_keys = ON');

	const db = drizzle(sqlite);
	bootstrapLegacyMigrations(sqlite, migrationsFolder);
	migrate(db, { migrationsFolder });
	sqlite.close();
}

export function ensureDataLayout({ packageRoot }) {
	const dataDir = resolveDataDir();
	const dbPath = resolveDbPath(dataDir);
	const migrationsFolder =
		process.env.DRIZZLE_MIGRATIONS_FOLDER?.trim() ?? join(packageRoot, 'drizzle');

	process.env.CHAT_GK_DATA ??= dataDir;
	process.env.DATABASE_URL ??= dbPath;
	process.env.DRIZZLE_MIGRATIONS_FOLDER ??= migrationsFolder;

	mkdirSync(dataDir, { recursive: true });
	mkdirSync(join(dataDir, 'uploads'), { recursive: true });
	mkdirSync(join(dataDir, 'generated'), { recursive: true });
	mkdirSync(dirname(dbPath), { recursive: true });

	const dbExisted = existsSync(dbPath);
	runDatabaseMigrations(dbPath, migrationsFolder);

	return {
		dataDir,
		dbPath,
		migrationsFolder,
		createdDatabase: !dbExisted
	};
}

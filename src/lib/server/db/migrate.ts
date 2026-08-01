import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type Database from 'better-sqlite3';
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import type * as schema from './schema';

type Journal = {
	entries: Array<{ tag: string; when: number }>;
};

function migrationsFolder() {
	return process.env.DRIZZLE_MIGRATIONS_FOLDER ?? join(process.cwd(), 'drizzle');
}

function hasMigrationJournal(sqlite: Database.Database): boolean {
	const row = sqlite
		.prepare(
			"SELECT name FROM sqlite_master WHERE type = 'table' AND name = '__drizzle_migrations'"
		)
		.get();
	return Boolean(row);
}

function schemaAlreadyApplied(sqlite: Database.Database): boolean {
	const row = sqlite
		.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'messages'")
		.get();
	return Boolean(row);
}

function readJournal(folder: string): Journal {
	return JSON.parse(readFileSync(join(folder, 'meta/_journal.json'), 'utf8')) as Journal;
}

function migrationHash(folder: string, tag: string) {
	const query = readFileSync(join(folder, `${tag}.sql`), 'utf8');
	return createHash('sha256').update(query).digest('hex');
}

function bootstrapLegacyMigrations(sqlite: Database.Database, folder: string) {
	if (hasMigrationJournal(sqlite) || !schemaAlreadyApplied(sqlite)) {
		return;
	}

	const journal = readJournal(folder);
	const initial = journal.entries[0];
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

export function runMigrations(
	database: BetterSQLite3Database<typeof schema>,
	sqlite: Database.Database
) {
	const folder = migrationsFolder();
	bootstrapLegacyMigrations(sqlite, folder);
	migrate(database, { migrationsFolder: folder });
}

import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { defineConfig } from 'drizzle-kit';

const dbPath = process.env.DATABASE_URL ?? 'data/app.db';
mkdirSync(dirname(dbPath), { recursive: true });

export default defineConfig({
	schema: './src/lib/server/db/schema.ts',
	out: './drizzle',
	dialect: 'sqlite',
	dbCredentials: {
		url: dbPath
	}
});

import { _ as __exportAll } from './index.js-ke3cHJav.js';
import { d as dbPath } from './config-CGN0_rSQ.js';
import { f as ensureStorageDirs } from './storage--fZTJt_Z.js';
import { relations } from 'drizzle-orm';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { sqliteTable, integer, real, text } from 'drizzle-orm/sqlite-core';

//#region src/lib/server/db/migrate.ts
function migrationsFolder() {
	return process.env.DRIZZLE_MIGRATIONS_FOLDER ?? join(process.cwd(), "drizzle");
}
function hasMigrationJournal(sqlite) {
	const row = sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = '__drizzle_migrations'").get();
	return Boolean(row);
}
function schemaAlreadyApplied(sqlite) {
	const row = sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'messages'").get();
	return Boolean(row);
}
function readJournal(folder) {
	return JSON.parse(readFileSync(join(folder, "meta/_journal.json"), "utf8"));
}
function migrationHash(folder, tag) {
	const query = readFileSync(join(folder, `${tag}.sql`), "utf8");
	return createHash("sha256").update(query).digest("hex");
}
function bootstrapLegacyMigrations(sqlite, folder) {
	if (hasMigrationJournal(sqlite) || !schemaAlreadyApplied(sqlite)) return;
	const initial = readJournal(folder).entries[0];
	if (!initial) return;
	sqlite.exec(`
		CREATE TABLE IF NOT EXISTS "__drizzle_migrations" (
			id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
			hash text NOT NULL,
			created_at numeric
		);
	`);
	sqlite.prepare("INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)").run(migrationHash(folder, initial.tag), initial.when);
}
function runMigrations(database, sqlite) {
	const folder = migrationsFolder();
	bootstrapLegacyMigrations(sqlite, folder);
	migrate(database, { migrationsFolder: folder });
}
//#endregion
//#region src/lib/server/db/schema.ts
var schema_exports = /* @__PURE__ */ __exportAll({
	attachments: () => attachments,
	attachmentsRelations: () => attachmentsRelations,
	conversations: () => conversations,
	conversationsRelations: () => conversationsRelations,
	generations: () => generations,
	generationsRelations: () => generationsRelations,
	messages: () => messages,
	messagesRelations: () => messagesRelations
});
var conversations = sqliteTable("conversations", {
	id: text("id").primaryKey(),
	title: text("title").notNull(),
	model: text("model").notNull(),
	systemPrompt: text("system_prompt"),
	temperature: real("temperature"),
	maxTokens: integer("max_tokens"),
	createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => /* @__PURE__ */ new Date()),
	updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => /* @__PURE__ */ new Date())
});
var messages = sqliteTable("messages", {
	id: text("id").primaryKey(),
	conversationId: text("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
	role: text("role", { enum: [
		"user",
		"assistant",
		"system"
	] }).notNull(),
	content: text("content").notNull().default(""),
	promptTokens: integer("prompt_tokens"),
	completionTokens: integer("completion_tokens"),
	totalTokens: integer("total_tokens"),
	costUsd: real("cost_usd"),
	createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => /* @__PURE__ */ new Date())
});
var attachments = sqliteTable("attachments", {
	id: text("id").primaryKey(),
	messageId: text("message_id").references(() => messages.id, { onDelete: "cascade" }),
	kind: text("kind", { enum: [
		"image",
		"video",
		"file",
		"audio"
	] }).notNull(),
	mimeType: text("mime_type").notNull(),
	filename: text("filename").notNull(),
	storagePath: text("storage_path").notNull(),
	size: integer("size").notNull()
});
var generations = sqliteTable("generations", {
	id: text("id").primaryKey(),
	conversationId: text("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
	messageId: text("message_id").references(() => messages.id, { onDelete: "set null" }),
	type: text("type", { enum: ["image", "video"] }).notNull(),
	status: text("status", { enum: [
		"pending",
		"running",
		"completed",
		"failed"
	] }).notNull().default("pending"),
	jobId: text("job_id"),
	model: text("model").notNull(),
	prompt: text("prompt").notNull(),
	resultPath: text("result_path"),
	error: text("error"),
	createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => /* @__PURE__ */ new Date()),
	updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => /* @__PURE__ */ new Date())
});
var conversationsRelations = relations(conversations, ({ many }) => ({
	messages: many(messages),
	generations: many(generations)
}));
var messagesRelations = relations(messages, ({ one, many }) => ({
	conversation: one(conversations, {
		fields: [messages.conversationId],
		references: [conversations.id]
	}),
	attachments: many(attachments)
}));
var attachmentsRelations = relations(attachments, ({ one }) => ({ message: one(messages, {
	fields: [attachments.messageId],
	references: [messages.id]
}) }));
var generationsRelations = relations(generations, ({ one }) => ({
	conversation: one(conversations, {
		fields: [generations.conversationId],
		references: [conversations.id]
	}),
	message: one(messages, {
		fields: [generations.messageId],
		references: [messages.id]
	})
}));
//#endregion
//#region src/lib/server/db/index.ts
mkdirSync(dirname(dbPath), { recursive: true });
ensureStorageDirs();
var sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
var db = drizzle(sqlite, { schema: schema_exports });
runMigrations(db, sqlite);

export { attachments as a, conversations as c, db as d, generations as g, messages as m };
//# sourceMappingURL=db-BYbdfFmC.js.map

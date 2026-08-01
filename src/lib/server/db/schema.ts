import { relations } from 'drizzle-orm';
import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const conversations = sqliteTable('conversations', {
	id: text('id').primaryKey(),
	title: text('title').notNull(),
	model: text('model').notNull(),
	systemPrompt: text('system_prompt'),
	temperature: real('temperature'),
	maxTokens: integer('max_tokens'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.$defaultFn(() => new Date()),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.$defaultFn(() => new Date())
});

export const messages = sqliteTable('messages', {
	id: text('id').primaryKey(),
	conversationId: text('conversation_id')
		.notNull()
		.references(() => conversations.id, { onDelete: 'cascade' }),
	role: text('role', { enum: ['user', 'assistant', 'system'] }).notNull(),
	content: text('content').notNull().default(''),
	promptTokens: integer('prompt_tokens'),
	completionTokens: integer('completion_tokens'),
	totalTokens: integer('total_tokens'),
	costUsd: real('cost_usd'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.$defaultFn(() => new Date())
});

export const attachments = sqliteTable('attachments', {
	id: text('id').primaryKey(),
	messageId: text('message_id').references(() => messages.id, { onDelete: 'cascade' }),
	kind: text('kind', { enum: ['image', 'video', 'file', 'audio'] }).notNull(),
	mimeType: text('mime_type').notNull(),
	filename: text('filename').notNull(),
	storagePath: text('storage_path').notNull(),
	size: integer('size').notNull()
});

export const generations = sqliteTable('generations', {
	id: text('id').primaryKey(),
	conversationId: text('conversation_id')
		.notNull()
		.references(() => conversations.id, { onDelete: 'cascade' }),
	messageId: text('message_id').references(() => messages.id, { onDelete: 'set null' }),
	type: text('type', { enum: ['image', 'video'] }).notNull(),
	status: text('status', {
		enum: ['pending', 'running', 'completed', 'failed']
	})
		.notNull()
		.default('pending'),
	jobId: text('job_id'),
	model: text('model').notNull(),
	prompt: text('prompt').notNull(),
	resultPath: text('result_path'),
	error: text('error'),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.$defaultFn(() => new Date()),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.$defaultFn(() => new Date())
});

export const conversationsRelations = relations(conversations, ({ many }) => ({
	messages: many(messages),
	generations: many(generations)
}));

export const messagesRelations = relations(messages, ({ one, many }) => ({
	conversation: one(conversations, {
		fields: [messages.conversationId],
		references: [conversations.id]
	}),
	attachments: many(attachments)
}));

export const attachmentsRelations = relations(attachments, ({ one }) => ({
	message: one(messages, {
		fields: [attachments.messageId],
		references: [messages.id]
	})
}));

export const generationsRelations = relations(generations, ({ one }) => ({
	conversation: one(conversations, {
		fields: [generations.conversationId],
		references: [conversations.id]
	}),
	message: one(messages, {
		fields: [generations.messageId],
		references: [messages.id]
	})
}));

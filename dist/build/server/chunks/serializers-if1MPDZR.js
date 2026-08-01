import { m as mediaUrlFromPath } from './storage--fZTJt_Z.js';
import { d as db, c as conversations, m as messages, a as attachments, g as generations } from './db-BYbdfFmC.js';
import { desc, eq, asc } from 'drizzle-orm';

//#region src/lib/server/serializers.ts
function toIso(date) {
	return date ? date.toISOString() : (/* @__PURE__ */ new Date()).toISOString();
}
function attachmentToDto(row) {
	return {
		id: row.id,
		kind: row.kind,
		mimeType: row.mimeType,
		filename: row.filename,
		url: mediaUrlFromPath(row.storagePath),
		size: row.size
	};
}
function conversationToDto(row) {
	return {
		id: row.id,
		title: row.title,
		model: row.model,
		systemPrompt: row.systemPrompt ?? void 0,
		temperature: row.temperature ?? void 0,
		maxTokens: row.maxTokens ?? void 0,
		createdAt: toIso(row.createdAt),
		updatedAt: toIso(row.updatedAt)
	};
}
function getConversationDetail(id) {
	const conversation = db.select().from(conversations).where(eq(conversations.id, id)).get();
	if (!conversation) return null;
	const messageDtos = db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(asc(messages.createdAt)).all().map((message) => {
		const messageAttachments = db.select().from(attachments).where(eq(attachments.messageId, message.id)).all();
		const generation = db.select().from(generations).where(eq(generations.messageId, message.id)).get();
		return {
			id: message.id,
			role: message.role,
			content: message.content,
			createdAt: toIso(message.createdAt),
			attachments: messageAttachments.map(attachmentToDto),
			usage: message.promptTokens != null || message.completionTokens != null || message.totalTokens != null || message.costUsd != null ? {
				promptTokens: message.promptTokens ?? void 0,
				completionTokens: message.completionTokens ?? void 0,
				totalTokens: message.totalTokens ?? void 0,
				costUsd: message.costUsd ?? void 0
			} : void 0,
			generation: generation ? {
				id: generation.id,
				type: generation.type,
				status: generation.status,
				resultUrl: generation.resultPath ? mediaUrlFromPath(generation.resultPath) : void 0,
				error: generation.error ?? void 0
			} : void 0
		};
	});
	return {
		...conversationToDto(conversation),
		messages: messageDtos,
		pendingGenerations: db.select().from(generations).where(eq(generations.conversationId, id)).all().filter((generation) => !generation.messageId && generation.status !== "completed").map((generation) => ({
			id: generation.id,
			role: "assistant",
			content: generation.status === "failed" ? generation.error ?? "Génération échouée" : `Génération ${generation.type} en cours…`,
			createdAt: toIso(generation.createdAt),
			attachments: [],
			generation: {
				id: generation.id,
				type: generation.type,
				status: generation.status,
				resultUrl: generation.resultPath ? mediaUrlFromPath(generation.resultPath) : void 0,
				error: generation.error ?? void 0
			}
		}))
	};
}
function listConversations() {
	return db.select().from(conversations).orderBy(desc(conversations.updatedAt)).all().map(conversationToDto);
}

export { attachmentToDto as a, conversationToDto as c, getConversationDetail as g, listConversations as l };
//# sourceMappingURL=serializers-if1MPDZR.js.map

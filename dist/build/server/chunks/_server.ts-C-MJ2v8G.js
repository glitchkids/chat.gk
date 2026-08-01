import { d as db, c as conversations, m as messages } from './db-BYbdfFmC.js';
import { l as linkAttachmentsToMessage } from './attachments-Capt5aKs.js';
import { b as buildChatHistory, g as getConversationGenerationOptions, r as runAssistantStream, d as deriveConversationTitle, t as touchConversation } from './chat-stream-DNChUE0F.js';
import { e as error } from './index.js-ke3cHJav.js';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import './config-CGN0_rSQ.js';
import 'node:path';
import './storage--fZTJt_Z.js';
import 'node:fs';
import 'better-sqlite3';
import 'drizzle-orm/better-sqlite3';
import 'drizzle-orm/better-sqlite3/migrator';
import 'drizzle-orm/sqlite-core';
import './serializers-if1MPDZR.js';
import 'stream';
import 'module';

//#region src/routes/api/chat/+server.ts
var POST = async ({ request }) => {
	const body = await request.json().catch(() => null);
	if (!body || typeof body.conversationId !== "string" || typeof body.content !== "string") error(400, "conversationId et content sont requis");
	const conversation = db.select().from(conversations).where(eq(conversations.id, body.conversationId)).get();
	if (!conversation) error(404, "Conversation introuvable");
	const attachmentIds = Array.isArray(body.attachmentIds) ? body.attachmentIds.filter((id) => typeof id === "string") : [];
	const userMessageId = randomUUID();
	const now = /* @__PURE__ */ new Date();
	db.insert(messages).values({
		id: userMessageId,
		conversationId: conversation.id,
		role: "user",
		content: body.content,
		createdAt: now
	}).run();
	linkAttachmentsToMessage(attachmentIds, userMessageId);
	const chatMessages = await buildChatHistory(conversation.id);
	const assistantMessageId = randomUUID();
	db.insert(messages).values({
		id: assistantMessageId,
		conversationId: conversation.id,
		role: "assistant",
		content: "",
		createdAt: /* @__PURE__ */ new Date()
	}).run();
	const generationOptions = getConversationGenerationOptions(conversation.id);
	const stream = new ReadableStream({ async start(controller) {
		const encoder = new TextEncoder();
		const send = (payload) => {
			controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
		};
		try {
			const result = await runAssistantStream({
				conversationId: conversation.id,
				model: conversation.model,
				chatMessages,
				assistantMessageId,
				temperature: generationOptions.temperature,
				maxTokens: generationOptions.maxTokens,
				signal: request.signal,
				send
			});
			if (conversation.title === "Nouvelle conversation" && body.content.trim()) {
				const title = deriveConversationTitle(body.content);
				db.update(conversations).set({
					title,
					updatedAt: /* @__PURE__ */ new Date()
				}).where(eq(conversations.id, conversation.id)).run();
			} else touchConversation(conversation.id);
			send({
				type: result.aborted ? "aborted" : "done",
				userMessageId,
				assistantMessageId,
				content: result.content,
				attachments: result.attachments,
				usage: result.usage
			});
		} catch (err) {
			db.delete(messages).where(eq(messages.id, assistantMessageId)).run();
			send({
				type: "error",
				message: err instanceof Error ? err.message : "Erreur lors du chat"
			});
		} finally {
			controller.close();
		}
	} });
	return new Response(stream, { headers: {
		"Content-Type": "text/event-stream",
		"Cache-Control": "no-cache",
		Connection: "keep-alive"
	} });
};

export { POST };
//# sourceMappingURL=_server.ts-C-MJ2v8G.js.map

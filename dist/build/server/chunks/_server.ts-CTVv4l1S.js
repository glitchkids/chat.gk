import { d as db, m as messages, c as conversations } from './db-BYbdfFmC.js';
import { e as deleteAssistantMessage, b as buildChatHistory, s as streamAssistantReply } from './chat-stream-DNChUE0F.js';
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
import './attachments-Capt5aKs.js';
import './serializers-if1MPDZR.js';
import 'stream';
import 'module';

//#region src/routes/api/messages/[id]/regenerate/+server.ts
var POST = async ({ params, request }) => {
	if (!params.id) error(400, "ID requis");
	const message = db.select().from(messages).where(eq(messages.id, params.id)).get();
	if (!message) error(404, "Message introuvable");
	if (message.role !== "assistant") error(400, "Seuls les messages assistant peuvent être régénérés");
	const conversation = db.select().from(conversations).where(eq(conversations.id, message.conversationId)).get();
	if (!conversation) error(404, "Conversation introuvable");
	deleteAssistantMessage(params.id);
	const chatMessages = await buildChatHistory(conversation.id);
	const assistantMessageId = randomUUID();
	db.insert(messages).values({
		id: assistantMessageId,
		conversationId: conversation.id,
		role: "assistant",
		content: "",
		createdAt: /* @__PURE__ */ new Date()
	}).run();
	const stream = new ReadableStream({ async start(controller) {
		const encoder = new TextEncoder();
		const send = (payload) => {
			controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
		};
		try {
			const result = await streamAssistantReply({
				conversationId: conversation.id,
				model: conversation.model,
				chatMessages,
				assistantMessageId,
				signal: request.signal,
				send
			});
			send({
				type: result.aborted ? "aborted" : "done",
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
//# sourceMappingURL=_server.ts-CTVv4l1S.js.map

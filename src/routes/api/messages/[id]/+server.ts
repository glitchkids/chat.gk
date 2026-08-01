import { error, type RequestHandler } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { buildChatHistory, deleteMessageAndFollowing, deleteMessagesAfter } from '$lib/server/messages';
import { streamAssistantReply } from '$lib/server/chat-stream';
import { db } from '$lib/server/db';
import { conversations, messages } from '$lib/server/db/schema';

function createAssistantStreamResponse(
	conversationId: string,
	model: string,
	chatMessages: Awaited<ReturnType<typeof buildChatHistory>>,
	assistantMessageId: string,
	request: Request
) {
	const stream = new ReadableStream({
		async start(controller) {
			const encoder = new TextEncoder();
			const send = (payload: Record<string, unknown>) => {
				controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
			};

			try {
				const result = await streamAssistantReply({
					conversationId,
					model,
					chatMessages,
					assistantMessageId,
					signal: request.signal,
					send
				});

				send({
					type: result.aborted ? 'aborted' : 'done',
					assistantMessageId,
					content: result.content,
					attachments: result.attachments,
					usage: result.usage
				});
			} catch (err) {
				db.delete(messages).where(eq(messages.id, assistantMessageId)).run();
				send({
					type: 'error',
					message: err instanceof Error ? err.message : 'Erreur lors du chat'
				});
			} finally {
				controller.close();
			}
		}
	});

	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache',
			Connection: 'keep-alive'
		}
	});
}

export const PATCH: RequestHandler = async ({ params, request }) => {
	if (!params.id) error(400, 'ID requis');

	const body = await request.json().catch(() => null);
	if (!body || typeof body.content !== 'string') {
		error(400, 'content est requis');
	}

	const message = db.select().from(messages).where(eq(messages.id, params.id)).get();
	if (!message) error(404, 'Message introuvable');
	if (message.role !== 'user') error(400, 'Seuls les messages utilisateur peuvent être modifiés');

	const content = body.content.trim();
	if (!content) error(400, 'Le contenu ne peut pas être vide');

	const conversation = db
		.select()
		.from(conversations)
		.where(eq(conversations.id, message.conversationId))
		.get();
	if (!conversation) error(404, 'Conversation introuvable');

	db.update(messages).set({ content }).where(eq(messages.id, params.id)).run();
	deleteMessagesAfter(params.id);

	const chatMessages = await buildChatHistory(conversation.id);

	const assistantMessageId = randomUUID();
	db.insert(messages)
		.values({
			id: assistantMessageId,
			conversationId: conversation.id,
			role: 'assistant',
			content: '',
			createdAt: new Date()
		})
		.run();

	return createAssistantStreamResponse(
		conversation.id,
		conversation.model,
		chatMessages,
		assistantMessageId,
		request
	);
};

export const DELETE: RequestHandler = async ({ params }) => {
	if (!params.id) error(400, 'ID requis');

	const message = deleteMessageAndFollowing(params.id);
	if (!message) error(404, 'Message introuvable');

	return new Response(null, { status: 204 });
};

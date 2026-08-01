import { asc, desc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { attachments, conversations, generations, messages } from '$lib/server/db/schema';
import {
	buildContentParts,
	buildMessageContent,
	type ChatMessage
} from '$lib/server/attachments';

export async function buildChatHistory(
	conversationId: string,
	options?: {
		extraUserMessage?: { content: string; attachmentIds: string[] };
		excludeMessageIds?: string[];
	}
): Promise<ChatMessage[]> {
	const conversation = db
		.select()
		.from(conversations)
		.where(eq(conversations.id, conversationId))
		.get();

	if (!conversation) {
		throw new Error('Conversation introuvable');
	}

	const exclude = new Set(options?.excludeMessageIds ?? []);
	const historyRows = db
		.select()
		.from(messages)
		.where(eq(messages.conversationId, conversationId))
		.orderBy(asc(messages.createdAt))
		.all()
		.filter((message) => !exclude.has(message.id));

	const chatMessages: ChatMessage[] = [];

	if (conversation.systemPrompt?.trim()) {
		chatMessages.push({ role: 'system', content: conversation.systemPrompt.trim() });
	}

	for (const message of historyRows) {
		if (message.role === 'user') {
			const content = await buildMessageContent(message.id, message.content);
			chatMessages.push({ role: 'user', content });
			continue;
		}

		if (message.role === 'assistant') {
			chatMessages.push({ role: 'assistant', content: message.content });
			continue;
		}

		chatMessages.push({ role: 'system', content: message.content });
	}

	if (options?.extraUserMessage) {
		const content = await buildContentParts(
			options.extraUserMessage.attachmentIds,
			options.extraUserMessage.content
		);
		chatMessages.push({ role: 'user', content });
	}

	return chatMessages;
}

export function deleteMessageAndFollowing(messageId: string) {
	const message = db.select().from(messages).where(eq(messages.id, messageId)).get();
	if (!message) return null;

	const following = db
		.select()
		.from(messages)
		.where(eq(messages.conversationId, message.conversationId))
		.all()
		.filter((row) => row.createdAt >= message.createdAt);

	for (const row of following) {
		db.delete(generations).where(eq(generations.messageId, row.id)).run();
		db.delete(messages).where(eq(messages.id, row.id)).run();
	}

	return message;
}

export function deleteMessagesAfter(messageId: string) {
	const message = db.select().from(messages).where(eq(messages.id, messageId)).get();
	if (!message) return null;

	const later = db
		.select()
		.from(messages)
		.where(eq(messages.conversationId, message.conversationId))
		.all()
		.filter((row) => row.id !== messageId && row.createdAt > message.createdAt);

	for (const row of later) {
		db.delete(generations).where(eq(generations.messageId, row.id)).run();
		db.delete(messages).where(eq(messages.id, row.id)).run();
	}

	return message;
}

export function deleteAssistantMessage(messageId: string) {
	const message = db.select().from(messages).where(eq(messages.id, messageId)).get();
	if (!message || message.role !== 'assistant') return null;

	db.delete(generations).where(eq(generations.messageId, messageId)).run();
	const messageAttachments = db
		.select()
		.from(attachments)
		.where(eq(attachments.messageId, messageId))
		.all();
	for (const attachment of messageAttachments) {
		db.delete(attachments).where(eq(attachments.id, attachment.id)).run();
	}
	db.delete(messages).where(eq(messages.id, messageId)).run();

	return message;
}

export function touchConversation(conversationId: string) {
	db.update(conversations)
		.set({ updatedAt: new Date() })
		.where(eq(conversations.id, conversationId))
		.run();
}

export function deriveConversationTitle(prompt: string): string {
	const single = prompt.replace(/\s+/g, ' ').trim();
	if (!single) return 'Nouvelle conversation';
	if (single.length <= 50) return single;
	return `${single.slice(0, 47)}…`;
}

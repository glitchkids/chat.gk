import { asc, desc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { attachments, conversations, generations, messages } from '$lib/server/db/schema';
import type {
	AttachmentDto,
	ConversationDetailDto,
	ConversationDto,
	MessageDto
} from '$lib/types';
import { mediaUrlFromPath } from '$lib/server/storage';

function toIso(date: Date | null | undefined) {
	return date ? date.toISOString() : new Date().toISOString();
}

export function attachmentToDto(row: typeof attachments.$inferSelect): AttachmentDto {
	return {
		id: row.id,
		kind: row.kind,
		mimeType: row.mimeType,
		filename: row.filename,
		url: mediaUrlFromPath(row.storagePath),
		size: row.size
	};
}

export function conversationToDto(row: typeof conversations.$inferSelect): ConversationDto {
	return {
		id: row.id,
		title: row.title,
		model: row.model,
		systemPrompt: row.systemPrompt ?? undefined,
		temperature: row.temperature ?? undefined,
		maxTokens: row.maxTokens ?? undefined,
		createdAt: toIso(row.createdAt),
		updatedAt: toIso(row.updatedAt)
	};
}

export function getConversationDetail(id: string): ConversationDetailDto | null {
	const conversation = db.select().from(conversations).where(eq(conversations.id, id)).get();
	if (!conversation) return null;

	const messageRows = db
		.select()
		.from(messages)
		.where(eq(messages.conversationId, id))
		.orderBy(asc(messages.createdAt))
		.all();

	const messageDtos: MessageDto[] = messageRows.map((message) => {
		const messageAttachments = db
			.select()
			.from(attachments)
			.where(eq(attachments.messageId, message.id))
			.all();

		const generation = db
			.select()
			.from(generations)
			.where(eq(generations.messageId, message.id))
			.get();

		return {
			id: message.id,
			role: message.role,
			content: message.content,
			createdAt: toIso(message.createdAt),
			attachments: messageAttachments.map(attachmentToDto),
			usage:
				message.promptTokens != null ||
				message.completionTokens != null ||
				message.totalTokens != null ||
				message.costUsd != null
					? {
							promptTokens: message.promptTokens ?? undefined,
							completionTokens: message.completionTokens ?? undefined,
							totalTokens: message.totalTokens ?? undefined,
							costUsd: message.costUsd ?? undefined
						}
					: undefined,
			generation: generation
				? {
						id: generation.id,
						type: generation.type,
						status: generation.status,
						resultUrl: generation.resultPath
							? mediaUrlFromPath(generation.resultPath)
							: undefined,
						error: generation.error ?? undefined
					}
				: undefined
		};
	});

	return {
		...conversationToDto(conversation),
		messages: messageDtos,
		pendingGenerations: db
			.select()
			.from(generations)
			.where(eq(generations.conversationId, id))
			.all()
			.filter((generation) => !generation.messageId && generation.status !== 'completed')
			.map((generation) => ({
				id: generation.id,
				role: 'assistant' as const,
				content:
					generation.status === 'failed'
						? (generation.error ?? 'Génération échouée')
						: `Génération ${generation.type} en cours…`,
				createdAt: toIso(generation.createdAt),
				attachments: [],
				generation: {
					id: generation.id,
					type: generation.type,
					status: generation.status,
					resultUrl: generation.resultPath
						? mediaUrlFromPath(generation.resultPath)
						: undefined,
					error: generation.error ?? undefined
				}
			}))
	};
}

export function listConversations(): ConversationDto[] {
	return db
		.select()
		.from(conversations)
		.orderBy(desc(conversations.updatedAt))
		.all()
		.map(conversationToDto);
}

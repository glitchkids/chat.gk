import { error, json, type RequestHandler } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import type { ImageGenerationResponse } from '@openrouter/sdk/models';
import { db } from '$lib/server/db';
import { conversations, generations, messages } from '$lib/server/db/schema';
import { getOpenRouterMediaClient } from '$lib/server/openrouter-media';
import { linkAttachmentsToMessage } from '$lib/server/attachments';
import { guessExtension, saveGenerated, mediaUrlFromPath } from '$lib/server/storage';

export const POST: RequestHandler = async ({ request }) => {
	const body = await request.json().catch(() => null);

	if (!body || typeof body.conversationId !== 'string' || typeof body.prompt !== 'string') {
		error(400, 'conversationId et prompt sont requis');
	}

	const conversation = db
		.select()
		.from(conversations)
		.where(eq(conversations.id, body.conversationId))
		.get();

	if (!conversation) error(404, 'Conversation introuvable');

	const prompt = body.prompt.trim();
	if (!prompt) error(400, 'Le prompt ne peut pas être vide');

	const model = typeof body.model === 'string' ? body.model : conversation.model;
	const attachmentIds = Array.isArray(body.attachmentIds)
		? body.attachmentIds.filter((id: unknown): id is string => typeof id === 'string')
		: [];
	const generationId = randomUUID();
	const userMessageId = randomUUID();
	const assistantMessageId = randomUUID();
	const now = new Date();

	db.insert(messages)
		.values({
			id: userMessageId,
			conversationId: conversation.id,
			role: 'user',
			content: prompt,
			createdAt: now
		})
		.run();

	linkAttachmentsToMessage(attachmentIds, userMessageId);

	db.insert(generations)
		.values({
			id: generationId,
			conversationId: conversation.id,
			messageId: null,
			type: 'image',
			status: 'running',
			model,
			prompt,
			createdAt: now,
			updatedAt: now
		})
		.run();

	try {
		const result = (await getOpenRouterMediaClient().images.generate({
			imageGenerationRequest: {
				model,
				prompt
			}
		})) as ImageGenerationResponse;

		const image = result.data[0];
		if (!image?.b64Json) {
			throw new Error('Aucune image retournée par le modèle');
		}

		const ext = guessExtension(image.mediaType ?? 'image/png') || '.png';
		const buffer = Buffer.from(image.b64Json, 'base64');
		const resultPath = saveGenerated(buffer, ext);

		db.insert(messages)
			.values({
				id: assistantMessageId,
				conversationId: conversation.id,
				role: 'assistant',
				content: 'Image générée',
				createdAt: new Date()
			})
			.run();

		db.update(generations)
			.set({
				status: 'completed',
				messageId: assistantMessageId,
				resultPath,
				updatedAt: new Date()
			})
			.where(eq(generations.id, generationId))
			.run();

		db.update(conversations)
			.set({ updatedAt: new Date(), model })
			.where(eq(conversations.id, conversation.id))
			.run();

		return json({
			generationId,
			userMessageId,
			assistantMessageId,
			status: 'completed',
			resultUrl: mediaUrlFromPath(resultPath)
		});
	} catch (err) {
		const message = err instanceof Error ? err.message : 'Erreur de génération image';

		db.update(generations)
			.set({
				status: 'failed',
				error: message,
				updatedAt: new Date()
			})
			.where(eq(generations.id, generationId))
			.run();

		error(500, message);
	}
};

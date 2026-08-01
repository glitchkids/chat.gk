import { error, json, type RequestHandler } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import type { VideoGenerationResponse } from '@openrouter/sdk/models';
import { db } from '$lib/server/db';
import { conversations, generations, messages } from '$lib/server/db/schema';
import { getOpenRouterMediaClient } from '$lib/server/openrouter-media';
import { linkAttachmentsToMessage } from '$lib/server/attachments';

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
	const aspectRatio =
		body.aspectRatio === '9:16' || body.aspectRatio === '1:1' ? body.aspectRatio : '16:9';
	const duration = body.duration === 4 || body.duration === 12 ? body.duration : 8;
	const resolution =
		body.resolution === '480p' || body.resolution === '1080p' ? body.resolution : '720p';
	const generationId = randomUUID();
	const userMessageId = randomUUID();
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
			type: 'video',
			status: 'pending',
			model,
			prompt,
			createdAt: now,
			updatedAt: now
		})
		.run();

	try {
		const result = (await getOpenRouterMediaClient().videoGeneration.generate({
			videoGenerationRequest: {
				model,
				prompt,
				aspectRatio,
				duration,
				resolution
			}
		})) as VideoGenerationResponse;

		db.update(generations)
			.set({
				status: 'running',
				jobId: result.id,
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
			jobId: result.id,
			status: result.status
		});
	} catch (err) {
		const message = err instanceof Error ? err.message : 'Erreur de génération vidéo';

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

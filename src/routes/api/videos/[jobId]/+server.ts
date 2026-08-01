import { error, json, type RequestHandler } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import type { VideoGenerationResponse } from '@openrouter/sdk/models';
import { db } from '$lib/server/db';
import { conversations, generations, messages } from '$lib/server/db/schema';
import { getOpenRouterMediaClient } from '$lib/server/openrouter-media';
import { mediaUrlFromPath, saveGenerated } from '$lib/server/storage';

async function downloadVideo(jobId: string): Promise<Buffer> {
	const stream = await getOpenRouterMediaClient().videoGeneration.getVideoContent({ jobId });
	const reader = stream.getReader();
	const chunks: Uint8Array[] = [];

	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		if (value) chunks.push(value);
	}

	return Buffer.concat(chunks);
}

export const GET: RequestHandler = async ({ params }) => {
	if (!params.jobId) error(400, 'ID de génération requis');

	const generation = db.select().from(generations).where(eq(generations.id, params.jobId)).get();

	if (!generation) error(404, 'Génération introuvable');
	if (!generation.jobId) {
		return json({
			generationId: generation.id,
			status: generation.status,
			error: generation.error
		});
	}

	if (generation.status === 'completed' && generation.resultPath) {
		return json({
			generationId: generation.id,
			status: 'completed',
			resultUrl: mediaUrlFromPath(generation.resultPath)
		});
	}

	if (generation.status === 'failed') {
		return json({
			generationId: generation.id,
			status: 'failed',
			error: generation.error ?? 'Échec de la génération'
		});
	}

	try {
		const result = (await getOpenRouterMediaClient().videoGeneration.getGeneration({
			jobId: generation.jobId
		})) as VideoGenerationResponse;

		if (result.status === 'completed') {
			let buffer: Buffer;

			if (result.unsignedUrls?.[0]) {
				const response = await fetch(result.unsignedUrls[0]);
				if (!response.ok) throw new Error('Impossible de télécharger la vidéo');
				buffer = Buffer.from(await response.arrayBuffer());
			} else {
				buffer = await downloadVideo(generation.jobId);
			}

			const resultPath = saveGenerated(buffer, '.mp4');
			const assistantMessageId = randomUUID();

			db.insert(messages)
				.values({
					id: assistantMessageId,
					conversationId: generation.conversationId,
					role: 'assistant',
					content: 'Vidéo générée',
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
				.where(eq(generations.id, generation.id))
				.run();

			db.update(conversations)
				.set({ updatedAt: new Date() })
				.where(eq(conversations.id, generation.conversationId))
				.run();

			return json({
				generationId: generation.id,
				status: 'completed',
				assistantMessageId,
				resultUrl: mediaUrlFromPath(resultPath)
			});
		}

		if (result.status === 'failed' || result.status === 'cancelled' || result.status === 'expired') {
			const errorMessage = result.error ?? `Statut: ${result.status}`;

			db.update(generations)
				.set({
					status: 'failed',
					error: errorMessage,
					updatedAt: new Date()
				})
				.where(eq(generations.id, generation.id))
				.run();

			return json({
				generationId: generation.id,
				status: 'failed',
				error: errorMessage
			});
		}

		db.update(generations)
			.set({ status: 'running', updatedAt: new Date() })
			.where(eq(generations.id, generation.id))
			.run();

		return json({
			generationId: generation.id,
			status: result.status
		});
	} catch (err) {
		const message = err instanceof Error ? err.message : 'Erreur lors du polling vidéo';
		error(500, message);
	}
};

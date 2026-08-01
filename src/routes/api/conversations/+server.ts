import { json, type RequestHandler } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { db } from '$lib/server/db';
import { conversations } from '$lib/server/db/schema';
import { conversationToDto, listConversations } from '$lib/server/serializers';
import { getDefaultModelId } from '$lib/server/models';

export const GET: RequestHandler = async () => {
	return json(listConversations());
};

export const POST: RequestHandler = async ({ request }) => {
	const body = (await request.json().catch(() => ({}))) as {
		model?: string;
		title?: string;
	};

	const model =
		typeof body.model === 'string' && body.model.trim()
			? body.model.trim()
			: await getDefaultModelId();
	const title =
		typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Nouvelle conversation';

	const id = randomUUID();
	const now = new Date();

	db.insert(conversations)
		.values({
			id,
			title,
			model,
			systemPrompt: null,
			temperature: null,
			maxTokens: null,
			createdAt: now,
			updatedAt: now
		})
		.run();

	return json(
		conversationToDto({
			id,
			title,
			model,
			systemPrompt: null,
			temperature: null,
			maxTokens: null,
			createdAt: now,
			updatedAt: now
		}),
		{
		status: 201
	}
	);
};

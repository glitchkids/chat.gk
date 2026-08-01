import { error, json, type RequestHandler } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { conversations } from '$lib/server/db/schema';
import { getConversationDetail } from '$lib/server/serializers';

export const GET: RequestHandler = async ({ params }) => {
	if (!params.id) error(400, 'ID requis');
	const detail = getConversationDetail(params.id);
	if (!detail) error(404, 'Conversation introuvable');
	return json(detail);
};

export const PATCH: RequestHandler = async ({ params, request }) => {
	if (!params.id) error(400, 'ID requis');

	const body = await request.json().catch(() => ({}));
	const existing = db.select().from(conversations).where(eq(conversations.id, params.id)).get();
	if (!existing) error(404, 'Conversation introuvable');

	const updates: Partial<typeof conversations.$inferInsert> = {
		updatedAt: new Date()
	};

	if (typeof body.title === 'string' && body.title.trim()) {
		updates.title = body.title.trim();
	}
	if (typeof body.model === 'string' && body.model.trim()) {
		updates.model = body.model.trim();
	}
	if (typeof body.systemPrompt === 'string') {
		updates.systemPrompt = body.systemPrompt.trim() || null;
	}
	if (body.temperature === null) {
		updates.temperature = null;
	} else if (typeof body.temperature === 'number' && Number.isFinite(body.temperature)) {
		updates.temperature = body.temperature;
	}
	if (body.maxTokens === null) {
		updates.maxTokens = null;
	} else if (typeof body.maxTokens === 'number' && Number.isInteger(body.maxTokens) && body.maxTokens > 0) {
		updates.maxTokens = body.maxTokens;
	}

	db.update(conversations).set(updates).where(eq(conversations.id, params.id)).run();

	const detail = getConversationDetail(params.id);
	return json(detail);
};

export const DELETE: RequestHandler = async ({ params }) => {
	if (!params.id) error(400, 'ID requis');

	const existing = db.select().from(conversations).where(eq(conversations.id, params.id)).get();
	if (!existing) error(404, 'Conversation introuvable');

	db.delete(conversations).where(eq(conversations.id, params.id)).run();
	return json({ ok: true });
};

import { g as guessExtension, s as saveGenerated, m as mediaUrlFromPath } from './storage--fZTJt_Z.js';
import { d as db, c as conversations, m as messages, g as generations } from './db-BYbdfFmC.js';
import { l as linkAttachmentsToMessage } from './attachments-Capt5aKs.js';
import { g as getOpenRouterMediaClient } from './openrouter-media-D9XTTvs9.js';
import { e as error, j as json } from './index.js-ke3cHJav.js';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import './config-CGN0_rSQ.js';
import 'node:path';
import 'node:fs';
import 'better-sqlite3';
import 'drizzle-orm/better-sqlite3';
import 'drizzle-orm/better-sqlite3/migrator';
import 'drizzle-orm/sqlite-core';

//#region src/routes/api/images/+server.ts
var POST = async ({ request }) => {
	const body = await request.json().catch(() => null);
	if (!body || typeof body.conversationId !== "string" || typeof body.prompt !== "string") error(400, "conversationId et prompt sont requis");
	const conversation = db.select().from(conversations).where(eq(conversations.id, body.conversationId)).get();
	if (!conversation) error(404, "Conversation introuvable");
	const prompt = body.prompt.trim();
	if (!prompt) error(400, "Le prompt ne peut pas être vide");
	const model = typeof body.model === "string" ? body.model : conversation.model;
	const attachmentIds = Array.isArray(body.attachmentIds) ? body.attachmentIds.filter((id) => typeof id === "string") : [];
	const generationId = randomUUID();
	const userMessageId = randomUUID();
	const assistantMessageId = randomUUID();
	const now = /* @__PURE__ */ new Date();
	db.insert(messages).values({
		id: userMessageId,
		conversationId: conversation.id,
		role: "user",
		content: prompt,
		createdAt: now
	}).run();
	linkAttachmentsToMessage(attachmentIds, userMessageId);
	db.insert(generations).values({
		id: generationId,
		conversationId: conversation.id,
		messageId: null,
		type: "image",
		status: "running",
		model,
		prompt,
		createdAt: now,
		updatedAt: now
	}).run();
	try {
		const image = (await getOpenRouterMediaClient().images.generate({ imageGenerationRequest: {
			model,
			prompt
		} })).data[0];
		if (!image?.b64Json) throw new Error("Aucune image retournée par le modèle");
		const ext = guessExtension(image.mediaType ?? "image/png") || ".png";
		const buffer = Buffer.from(image.b64Json, "base64");
		const resultPath = saveGenerated(buffer, ext);
		db.insert(messages).values({
			id: assistantMessageId,
			conversationId: conversation.id,
			role: "assistant",
			content: "Image générée",
			createdAt: /* @__PURE__ */ new Date()
		}).run();
		db.update(generations).set({
			status: "completed",
			messageId: assistantMessageId,
			resultPath,
			updatedAt: /* @__PURE__ */ new Date()
		}).where(eq(generations.id, generationId)).run();
		db.update(conversations).set({
			updatedAt: /* @__PURE__ */ new Date(),
			model
		}).where(eq(conversations.id, conversation.id)).run();
		return json({
			generationId,
			userMessageId,
			assistantMessageId,
			status: "completed",
			resultUrl: mediaUrlFromPath(resultPath)
		});
	} catch (err) {
		const message = err instanceof Error ? err.message : "Erreur de génération image";
		db.update(generations).set({
			status: "failed",
			error: message,
			updatedAt: /* @__PURE__ */ new Date()
		}).where(eq(generations.id, generationId)).run();
		error(500, message);
	}
};

export { POST };
//# sourceMappingURL=_server.ts-Csa3PiFj.js.map

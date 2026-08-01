import { m as mediaUrlFromPath, s as saveGenerated } from './storage--fZTJt_Z.js';
import { d as db, g as generations, m as messages, c as conversations } from './db-BYbdfFmC.js';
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

//#region src/routes/api/videos/[jobId]/+server.ts
async function downloadVideo(jobId) {
	const reader = (await getOpenRouterMediaClient().videoGeneration.getVideoContent({ jobId })).getReader();
	const chunks = [];
	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		if (value) chunks.push(value);
	}
	return Buffer.concat(chunks);
}
var GET = async ({ params }) => {
	if (!params.jobId) error(400, "ID de génération requis");
	const generation = db.select().from(generations).where(eq(generations.id, params.jobId)).get();
	if (!generation) error(404, "Génération introuvable");
	if (!generation.jobId) return json({
		generationId: generation.id,
		status: generation.status,
		error: generation.error
	});
	if (generation.status === "completed" && generation.resultPath) return json({
		generationId: generation.id,
		status: "completed",
		resultUrl: mediaUrlFromPath(generation.resultPath)
	});
	if (generation.status === "failed") return json({
		generationId: generation.id,
		status: "failed",
		error: generation.error ?? "Échec de la génération"
	});
	try {
		const result = await getOpenRouterMediaClient().videoGeneration.getGeneration({ jobId: generation.jobId });
		if (result.status === "completed") {
			let buffer;
			if (result.unsignedUrls?.[0]) {
				const response = await fetch(result.unsignedUrls[0]);
				if (!response.ok) throw new Error("Impossible de télécharger la vidéo");
				buffer = Buffer.from(await response.arrayBuffer());
			} else buffer = await downloadVideo(generation.jobId);
			const resultPath = saveGenerated(buffer, ".mp4");
			const assistantMessageId = randomUUID();
			db.insert(messages).values({
				id: assistantMessageId,
				conversationId: generation.conversationId,
				role: "assistant",
				content: "Vidéo générée",
				createdAt: /* @__PURE__ */ new Date()
			}).run();
			db.update(generations).set({
				status: "completed",
				messageId: assistantMessageId,
				resultPath,
				updatedAt: /* @__PURE__ */ new Date()
			}).where(eq(generations.id, generation.id)).run();
			db.update(conversations).set({ updatedAt: /* @__PURE__ */ new Date() }).where(eq(conversations.id, generation.conversationId)).run();
			return json({
				generationId: generation.id,
				status: "completed",
				assistantMessageId,
				resultUrl: mediaUrlFromPath(resultPath)
			});
		}
		if (result.status === "failed" || result.status === "cancelled" || result.status === "expired") {
			const errorMessage = result.error ?? `Statut: ${result.status}`;
			db.update(generations).set({
				status: "failed",
				error: errorMessage,
				updatedAt: /* @__PURE__ */ new Date()
			}).where(eq(generations.id, generation.id)).run();
			return json({
				generationId: generation.id,
				status: "failed",
				error: errorMessage
			});
		}
		db.update(generations).set({
			status: "running",
			updatedAt: /* @__PURE__ */ new Date()
		}).where(eq(generations.id, generation.id)).run();
		return json({
			generationId: generation.id,
			status: result.status
		});
	} catch (err) {
		const message = err instanceof Error ? err.message : "Erreur lors du polling vidéo";
		error(500, message);
	}
};

export { GET };
//# sourceMappingURL=_server.ts-DEjiUHBS.js.map

import { d as db, c as conversations } from './db-BYbdfFmC.js';
import { l as listConversations, c as conversationToDto } from './serializers-if1MPDZR.js';
import { g as getDefaultModelId } from './models-CGxiajvG.js';
import { j as json } from './index.js-ke3cHJav.js';
import { randomUUID } from 'node:crypto';
import './config-CGN0_rSQ.js';
import 'node:path';
import './storage--fZTJt_Z.js';
import 'node:fs';
import 'drizzle-orm';
import 'better-sqlite3';
import 'drizzle-orm/better-sqlite3';
import 'drizzle-orm/better-sqlite3/migrator';
import 'drizzle-orm/sqlite-core';
import './openrouter-media-D9XTTvs9.js';

//#region src/routes/api/conversations/+server.ts
var GET = async () => {
	return json(listConversations());
};
var POST = async ({ request }) => {
	const body = await request.json().catch(() => ({}));
	const model = typeof body.model === "string" && body.model.trim() ? body.model.trim() : await getDefaultModelId();
	const title = typeof body.title === "string" && body.title.trim() ? body.title.trim() : "Nouvelle conversation";
	const id = randomUUID();
	const now = /* @__PURE__ */ new Date();
	db.insert(conversations).values({
		id,
		title,
		model,
		systemPrompt: null,
		temperature: null,
		maxTokens: null,
		createdAt: now,
		updatedAt: now
	}).run();
	return json(conversationToDto({
		id,
		title,
		model,
		systemPrompt: null,
		temperature: null,
		maxTokens: null,
		createdAt: now,
		updatedAt: now
	}), { status: 201 });
};

export { GET, POST };
//# sourceMappingURL=_server.ts-Du92UsIe.js.map

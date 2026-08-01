import { d as db, c as conversations } from './db-BYbdfFmC.js';
import { g as getConversationDetail } from './serializers-if1MPDZR.js';
import { e as error, j as json } from './index.js-ke3cHJav.js';
import { eq } from 'drizzle-orm';
import './config-CGN0_rSQ.js';
import 'node:path';
import './storage--fZTJt_Z.js';
import 'node:crypto';
import 'node:fs';
import 'better-sqlite3';
import 'drizzle-orm/better-sqlite3';
import 'drizzle-orm/better-sqlite3/migrator';
import 'drizzle-orm/sqlite-core';

//#region src/routes/api/conversations/[id]/+server.ts
var GET = async ({ params }) => {
	if (!params.id) error(400, "ID requis");
	const detail = getConversationDetail(params.id);
	if (!detail) error(404, "Conversation introuvable");
	return json(detail);
};
var PATCH = async ({ params, request }) => {
	if (!params.id) error(400, "ID requis");
	const body = await request.json().catch(() => ({}));
	if (!db.select().from(conversations).where(eq(conversations.id, params.id)).get()) error(404, "Conversation introuvable");
	const updates = { updatedAt: /* @__PURE__ */ new Date() };
	if (typeof body.title === "string" && body.title.trim()) updates.title = body.title.trim();
	if (typeof body.model === "string" && body.model.trim()) updates.model = body.model.trim();
	if (typeof body.systemPrompt === "string") updates.systemPrompt = body.systemPrompt.trim() || null;
	if (body.temperature === null) updates.temperature = null;
	else if (typeof body.temperature === "number" && Number.isFinite(body.temperature)) updates.temperature = body.temperature;
	if (body.maxTokens === null) updates.maxTokens = null;
	else if (typeof body.maxTokens === "number" && Number.isInteger(body.maxTokens) && body.maxTokens > 0) updates.maxTokens = body.maxTokens;
	db.update(conversations).set(updates).where(eq(conversations.id, params.id)).run();
	const detail = getConversationDetail(params.id);
	return json(detail);
};
var DELETE = async ({ params }) => {
	if (!params.id) error(400, "ID requis");
	if (!db.select().from(conversations).where(eq(conversations.id, params.id)).get()) error(404, "Conversation introuvable");
	db.delete(conversations).where(eq(conversations.id, params.id)).run();
	return json({ ok: true });
};

export { DELETE, GET, PATCH };
//# sourceMappingURL=_server.ts-BZ4fnH8i.js.map

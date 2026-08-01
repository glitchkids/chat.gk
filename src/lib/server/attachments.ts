import type { Prompt } from '@effect/ai';
import { eq, inArray } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { attachments } from '$lib/server/db/schema';
import { detectKind, readStorageFile, toDataUrl } from '$lib/server/storage';

type ContentPart = Prompt.TextPartEncoded | Prompt.FilePartEncoded;
export type ChatMessage = Prompt.MessageEncoded;

export async function buildContentParts(
	attachmentIds: string[],
	text: string
): Promise<string | ContentPart[]> {
	if (attachmentIds.length === 0) {
		return text;
	}

	const rows = db.select().from(attachments).where(inArray(attachments.id, attachmentIds)).all();
	return rowsToContentParts(rows, text);
}

export async function buildMessageContent(
	messageId: string,
	text: string
): Promise<string | ContentPart[]> {
	const rows = db.select().from(attachments).where(eq(attachments.messageId, messageId)).all();
	if (rows.length === 0) return text;
	return rowsToContentParts(rows, text);
}

function rowsToContentParts(
	rows: (typeof attachments.$inferSelect)[],
	text: string
): ContentPart[] {
	const parts: ContentPart[] = [];

	if (text.trim()) {
		parts.push({ type: 'text', text });
	}

	for (const row of rows) {
		const buffer = readStorageFile(row.storagePath);
		const dataUrl = toDataUrl(buffer, row.mimeType);

		switch (row.kind) {
			case 'image':
				parts.push({
					type: 'file',
					mediaType: row.mimeType,
					fileName: row.filename,
					data: dataUrl
				});
				break;
			case 'video':
				parts.push({
					type: 'file',
					mediaType: row.mimeType,
					fileName: row.filename,
					data: dataUrl
				});
				break;
			case 'audio': {
				const format = row.mimeType.includes('wav') ? 'wav' : 'mp3';
				parts.push({
					type: 'file',
					mediaType: row.mimeType || `audio/${format}`,
					fileName: row.filename,
					data: dataUrl
				});
				break;
			}
			default:
				parts.push({
					type: 'file',
					mediaType: row.mimeType,
					fileName: row.filename,
					data: dataUrl
				});
		}
	}

	return parts;
}

export function linkAttachmentsToMessage(attachmentIds: string[], messageId: string) {
	if (attachmentIds.length === 0) return;

	for (const id of attachmentIds) {
		db.update(attachments).set({ messageId }).where(eq(attachments.id, id)).run();
	}
}

export function kindFromMime(mimeType: string) {
	return detectKind(mimeType);
}

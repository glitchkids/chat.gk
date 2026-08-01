import { e as readStorageFile, t as toDataUrl } from './storage--fZTJt_Z.js';
import { d as db, a as attachments } from './db-BYbdfFmC.js';
import { eq } from 'drizzle-orm';

async function buildMessageContent(messageId, text) {
	const rows = db.select().from(attachments).where(eq(attachments.messageId, messageId)).all();
	if (rows.length === 0) return text;
	return rowsToContentParts(rows, text);
}
function rowsToContentParts(rows, text) {
	const parts = [];
	if (text.trim()) parts.push({
		type: "text",
		text
	});
	for (const row of rows) {
		const buffer = readStorageFile(row.storagePath);
		const dataUrl = toDataUrl(buffer, row.mimeType);
		switch (row.kind) {
			case "image":
				parts.push({
					type: "file",
					mediaType: row.mimeType,
					fileName: row.filename,
					data: dataUrl
				});
				break;
			case "video":
				parts.push({
					type: "file",
					mediaType: row.mimeType,
					fileName: row.filename,
					data: dataUrl
				});
				break;
			case "audio": {
				const format = row.mimeType.includes("wav") ? "wav" : "mp3";
				parts.push({
					type: "file",
					mediaType: row.mimeType || `audio/${format}`,
					fileName: row.filename,
					data: dataUrl
				});
				break;
			}
			default: parts.push({
				type: "file",
				mediaType: row.mimeType,
				fileName: row.filename,
				data: dataUrl
			});
		}
	}
	return parts;
}
function linkAttachmentsToMessage(attachmentIds, messageId) {
	if (attachmentIds.length === 0) return;
	for (const id of attachmentIds) db.update(attachments).set({ messageId }).where(eq(attachments.id, id)).run();
}

export { buildMessageContent as b, linkAttachmentsToMessage as l };
//# sourceMappingURL=attachments-Capt5aKs.js.map

import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { attachments } from '$lib/server/db/schema';
import type { AttachmentDto } from '$lib/types';
import { attachmentToDto } from '$lib/server/serializers';
import {
	detectKind,
	guessExtension,
	saveGenerated
} from '$lib/server/storage';

export async function persistStreamFile(
	messageId: string,
	mediaType: string,
	data: Uint8Array | string,
	index: number
): Promise<AttachmentDto> {
	const buffer = await fileDataToBuffer(data, mediaType);
	const ext = guessExtension(mediaType) || '.bin';
	const storagePath = saveGenerated(buffer, ext);
	const id = randomUUID();
	const filename = `generated-${index + 1}${ext}`;

	db.insert(attachments)
		.values({
			id,
			messageId,
			kind: detectKind(mediaType),
			mimeType: mediaType,
			filename,
			storagePath,
			size: buffer.byteLength
		})
		.run();

	const row = db.select().from(attachments).where(eq(attachments.id, id)).get();
	if (!row) {
		throw new Error('Impossible de persister la pièce jointe générée');
	}

	return attachmentToDto(row);
}

async function fileDataToBuffer(data: Uint8Array | string, mediaType: string): Promise<Buffer> {
	if (data instanceof Uint8Array) {
		return Buffer.from(data);
	}

	if (data.startsWith('data:')) {
		const match = data.match(/^data:[^;]*;base64,(.+)$/);
		if (match) {
			return Buffer.from(match[1], 'base64');
		}
	}

	if (data.startsWith('http://') || data.startsWith('https://')) {
		const response = await fetch(data);
		if (!response.ok) {
			throw new Error(`Impossible de télécharger le fichier (${response.status})`);
		}
		return Buffer.from(await response.arrayBuffer());
	}

	const decoded = Buffer.from(data, 'base64');
	if (decoded.byteLength > 0) {
		return decoded;
	}

	throw new Error(`Format de fichier non supporté pour ${mediaType}`);
}

import { error, json, type RequestHandler } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { db } from '$lib/server/db';
import { attachments } from '$lib/server/db/schema';
import { attachmentToDto } from '$lib/server/serializers';
import {
	saveUpload,
	validateUploadFile,
	validateUploadSize
} from '$lib/server/storage';

export const POST: RequestHandler = async ({ request }) => {
	const formData = await request.formData();
	const file = formData.get('file');

	if (!(file instanceof File)) {
		error(400, 'Aucun fichier fourni');
	}

	let upload;
	try {
		upload = validateUploadFile(file.name, file.type || '');
		validateUploadSize(upload.kind, file.size);
	} catch (err) {
		error(400, err instanceof Error ? err.message : 'Fichier refusé');
	}

	const buffer = Buffer.from(await file.arrayBuffer());
	const storagePath = saveUpload(buffer, upload.ext);
	const id = randomUUID();

	const row = {
		id,
		messageId: null,
		kind: upload.kind,
		mimeType: upload.mimeType,
		filename: file.name,
		storagePath,
		size: file.size
	};

	db.insert(attachments).values(row).run();

	return json(attachmentToDto(row), { status: 201 });
};

import { v as validateUploadFile, b as validateUploadSize, c as saveUpload } from './storage--fZTJt_Z.js';
import { d as db, a as attachments } from './db-BYbdfFmC.js';
import { a as attachmentToDto } from './serializers-if1MPDZR.js';
import { e as error, j as json } from './index.js-ke3cHJav.js';
import { randomUUID } from 'node:crypto';
import './config-CGN0_rSQ.js';
import 'node:path';
import 'node:fs';
import 'drizzle-orm';
import 'better-sqlite3';
import 'drizzle-orm/better-sqlite3';
import 'drizzle-orm/better-sqlite3/migrator';
import 'drizzle-orm/sqlite-core';

//#region src/routes/api/uploads/+server.ts
var POST = async ({ request }) => {
	const file = (await request.formData()).get("file");
	if (!(file instanceof File)) error(400, "Aucun fichier fourni");
	let upload;
	try {
		upload = validateUploadFile(file.name, file.type || "");
		validateUploadSize(upload.kind, file.size);
	} catch (err) {
		error(400, err instanceof Error ? err.message : "Fichier refusé");
	}
	const buffer = Buffer.from(await file.arrayBuffer());
	const storagePath = saveUpload(buffer, upload.ext);
	const row = {
		id: randomUUID(),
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

export { POST };
//# sourceMappingURL=_server.ts-hr1zwDUC.js.map

import { r as resolveMediaPath, a as mimeFromFilename } from './storage--fZTJt_Z.js';
import { e as error } from './index.js-ke3cHJav.js';
import { existsSync, readFileSync } from 'node:fs';
import './config-CGN0_rSQ.js';
import 'node:path';
import 'node:crypto';

//#region src/routes/api/media/[...path]/+server.ts
var GET = async ({ params }) => {
	if (!params.path) error(400, "Chemin requis");
	const segments = params.path.split("/");
	const filePath = resolveMediaPath(segments);
	if (!filePath || !existsSync(filePath)) error(404, "Fichier introuvable");
	const filename = segments[segments.length - 1] ?? "file";
	const buffer = readFileSync(filePath);
	const mimeType = mimeFromFilename(filename);
	return new Response(buffer, { headers: {
		"Content-Type": mimeType,
		"Cache-Control": "public, max-age=31536000, immutable"
	} });
};

export { GET };
//# sourceMappingURL=_server.ts-ClnaH9_K.js.map

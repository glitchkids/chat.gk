import { error, type RequestHandler } from '@sveltejs/kit';
import { existsSync, readFileSync } from 'node:fs';
import { mimeFromFilename, resolveMediaPath } from '$lib/server/storage';

export const GET: RequestHandler = async ({ params }) => {
	if (!params.path) error(400, 'Chemin requis');

	const segments = params.path.split('/');
	const filePath = resolveMediaPath(segments);

	if (!filePath || !existsSync(filePath)) {
		error(404, 'Fichier introuvable');
	}

	const filename = segments[segments.length - 1] ?? 'file';
	const buffer = readFileSync(filePath);
	const mimeType = mimeFromFilename(filename);

	return new Response(buffer, {
		headers: {
			'Content-Type': mimeType,
			'Cache-Control': 'public, max-age=31536000, immutable'
		}
	});
};

import { error, json, type RequestHandler } from '@sveltejs/kit';
import { listAllModels } from '$lib/server/models';

export const GET: RequestHandler = async ({ url }) => {
	try {
		const refresh = url.searchParams.get('refresh') === '1';
		const models = await listAllModels({ refresh });
		return json({ models });
	} catch (err) {
		error(500, err instanceof Error ? err.message : 'Impossible de charger les modèles');
	}
};

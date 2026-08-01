import { l as listAllModels } from './models-CGxiajvG.js';
import { j as json, e as error } from './index.js-ke3cHJav.js';
import './openrouter-media-D9XTTvs9.js';
import './config-CGN0_rSQ.js';
import 'node:path';

//#region src/routes/api/models/+server.ts
var GET = async ({ url }) => {
	try {
		const refresh = url.searchParams.get("refresh") === "1";
		const models = await listAllModels({ refresh });
		return json({ models });
	} catch (err) {
		error(500, err instanceof Error ? err.message : "Impossible de charger les modèles");
	}
};

export { GET };
//# sourceMappingURL=_server.ts-D0Td0rlg.js.map

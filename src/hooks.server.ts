import { assertConfig, logStartupPaths } from '$lib/server/config';
import type { Handle } from '@sveltejs/kit';

assertConfig();
logStartupPaths();

export const handle: Handle = async ({ event, resolve }) => {
	return resolve(event);
};

import { OpenRouter } from '@openrouter/sdk';
import { getAppOrigin, getOpenRouterApiKey } from '$lib/server/config';

let client: OpenRouter | undefined;

export function getOpenRouterMediaClient(): OpenRouter {
	if (!client) {
		client = new OpenRouter({
			apiKey: getOpenRouterApiKey(),
			httpReferer: getAppOrigin(),
			appTitle: 'chat.gk'
		});
	}
	return client;
}

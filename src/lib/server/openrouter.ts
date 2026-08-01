import { LanguageModel } from '@effect/ai';
import { OpenRouterClient, OpenRouterLanguageModel } from '@effect/ai-openrouter';
import { FetchHttpClient } from '@effect/platform';
import { getAppOrigin, getOpenRouterApiKey } from '$lib/server/config';
import { Effect, Layer, Redacted } from 'effect';

let openRouterLayer: Layer.Layer<OpenRouterClient.OpenRouterClient> | undefined;

export function getOpenRouterLayer() {
	if (!openRouterLayer) {
		openRouterLayer = OpenRouterClient.layer({
			apiKey: Redacted.make(getOpenRouterApiKey()),
			referrer: getAppOrigin(),
			title: 'chat.gk'
		}).pipe(Layer.provide(FetchHttpClient.layer));
	}
	return openRouterLayer;
}

export function modelDescriptor(model: string, config?: Record<string, unknown>) {
	return OpenRouterLanguageModel.model(model, config);
}

export function runOpenRouter<A, E, R>(
	effect: Effect.Effect<A, E, R | OpenRouterClient.OpenRouterClient>
) {
	return Effect.runPromise(
		effect.pipe(Effect.provide(getOpenRouterLayer())) as Effect.Effect<A, E, never>
	);
}

export function runWithModel<A, E>(
	model: string,
	effect: Effect.Effect<A, E, OpenRouterClient.OpenRouterClient | LanguageModel.LanguageModel>
) {
	return Effect.runPromise(
		effect.pipe(
			Effect.provide(modelDescriptor(model)),
			Effect.provide(getOpenRouterLayer())
		) as Effect.Effect<A, E, never>
	);
}

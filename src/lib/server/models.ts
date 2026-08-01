import { DEFAULT_MODEL } from '$lib/types';
import { getOpenRouterMediaClient } from '$lib/server/openrouter-media';

export interface ModelOption {
	id: string;
	label: string;
	description?: string;
	inputModalities: string[];
	outputModalities: string[];
}

const CACHE_TTL_MS = 5 * 60 * 1000;
let cache: { expires: number; models: ModelOption[] } | null = null;

export async function listAllModels(options?: { refresh?: boolean }): Promise<ModelOption[]> {
	if (options?.refresh) {
		cache = null;
	}

	if (cache && cache.expires > Date.now()) {
		return cache.models;
	}

	try {
		const [chatModels, imageModels, videoModels] = await Promise.all([
			listChatModels(),
			listImageModels(),
			listVideoModels()
		]);

		const merged = mergeModels([...chatModels, ...imageModels, ...videoModels]);

		if (merged.length > 0) {
			cache = { expires: Date.now() + CACHE_TTL_MS, models: merged };
			return merged;
		}
	} catch {
		// Fall through to static default below.
	}

	return fallbackOptions();
}

export async function getDefaultModelId(): Promise<string> {
	const models = await listAllModels();
	const preferred =
		models.find((model) => model.id === DEFAULT_MODEL) ??
		models.find((model) => model.outputModalities.includes('text'));
	return preferred?.id ?? models[0]?.id ?? DEFAULT_MODEL;
}

function mergeModels(models: ModelOption[]): ModelOption[] {
	const byId = new Map<string, ModelOption>();

	for (const model of models) {
		const existing = byId.get(model.id);
		if (!existing) {
			byId.set(model.id, { ...model });
			continue;
		}

		byId.set(model.id, {
			...existing,
			label: existing.label || model.label,
			description: existing.description ?? model.description,
			inputModalities: unionModalities(existing.inputModalities, model.inputModalities),
			outputModalities: unionModalities(existing.outputModalities, model.outputModalities)
		});
	}

	return Array.from(byId.values());
}

function unionModalities(left: string[], right: string[]): string[] {
	return Array.from(new Set([...left, ...right]));
}

async function listChatModels(): Promise<ModelOption[]> {
	const models: ModelOption[] = [];
	const seen = new Set<string>();
	const iterator = await getOpenRouterMediaClient().models.list({
		sort: 'most-popular',
		outputModalities: 'all'
	});

	for await (const page of iterator) {
		for (const model of page.result.data) {
			if (seen.has(model.id)) continue;
			seen.add(model.id);

			models.push({
				id: model.id,
				label: model.name,
				description: model.description,
				inputModalities: model.architecture.inputModalities,
				outputModalities: model.architecture.outputModalities
			});
		}
	}

	return models;
}

async function listImageModels(): Promise<ModelOption[]> {
	const response = await getOpenRouterMediaClient().images.listModels();
	return response.data.map((model) => ({
		id: model.id,
		label: model.name,
		description: model.description,
		inputModalities: model.architecture.inputModalities,
		outputModalities: model.architecture.outputModalities
	}));
}

async function listVideoModels(): Promise<ModelOption[]> {
	const response = await getOpenRouterMediaClient().videoGeneration.listVideosModels();
	return response.data.map((model) => ({
		id: model.id,
		label: model.name,
		description: model.description ?? undefined,
		inputModalities: buildVideoInputModalities(model.supportedFrameImages),
		outputModalities: ['video']
	}));
}

function buildVideoInputModalities(supportedFrameImages: Array<string> | null): string[] {
	const inputs = ['text'];
	if (supportedFrameImages && supportedFrameImages.length > 0) {
		inputs.push('image');
	}
	return inputs;
}

function fallbackOptions(): ModelOption[] {
	return [
		{
			id: DEFAULT_MODEL,
			label: DEFAULT_MODEL.split('/').pop() ?? DEFAULT_MODEL,
			inputModalities: ['text', 'image', 'video', 'file'],
			outputModalities: ['text']
		}
	];
}

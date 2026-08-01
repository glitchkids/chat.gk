import { g as getOpenRouterMediaClient } from './openrouter-media-D9XTTvs9.js';

//#region src/lib/types.ts
var DEFAULT_MODEL = "google/gemini-2.5-flash";

//#region src/lib/server/models.ts
var CACHE_TTL_MS = 3e5;
var cache = null;
async function listAllModels(options) {
	if (options?.refresh) cache = null;
	if (cache && cache.expires > Date.now()) return cache.models;
	try {
		const [chatModels, imageModels, videoModels] = await Promise.all([
			listChatModels(),
			listImageModels(),
			listVideoModels()
		]);
		const merged = mergeModels([
			...chatModels,
			...imageModels,
			...videoModels
		]);
		if (merged.length > 0) {
			cache = {
				expires: Date.now() + CACHE_TTL_MS,
				models: merged
			};
			return merged;
		}
	} catch {}
	return fallbackOptions();
}
async function getDefaultModelId() {
	const models = await listAllModels();
	return (models.find((model) => model.id === "google/gemini-2.5-flash") ?? models.find((model) => model.outputModalities.includes("text")))?.id ?? models[0]?.id ?? "google/gemini-2.5-flash";
}
function mergeModels(models) {
	const byId = /* @__PURE__ */ new Map();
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
function unionModalities(left, right) {
	return Array.from(/* @__PURE__ */ new Set([...left, ...right]));
}
async function listChatModels() {
	const models = [];
	const seen = /* @__PURE__ */ new Set();
	const iterator = await getOpenRouterMediaClient().models.list({
		sort: "most-popular",
		outputModalities: "all"
	});
	for await (const page of iterator) for (const model of page.result.data) {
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
	return models;
}
async function listImageModels() {
	return (await getOpenRouterMediaClient().images.listModels()).data.map((model) => ({
		id: model.id,
		label: model.name,
		description: model.description,
		inputModalities: model.architecture.inputModalities,
		outputModalities: model.architecture.outputModalities
	}));
}
async function listVideoModels() {
	return (await getOpenRouterMediaClient().videoGeneration.listVideosModels()).data.map((model) => ({
		id: model.id,
		label: model.name,
		description: model.description ?? void 0,
		inputModalities: buildVideoInputModalities(model.supportedFrameImages),
		outputModalities: ["video"]
	}));
}
function buildVideoInputModalities(supportedFrameImages) {
	const inputs = ["text"];
	if (supportedFrameImages && supportedFrameImages.length > 0) inputs.push("image");
	return inputs;
}
function fallbackOptions() {
	return [{
		id: DEFAULT_MODEL,
		label: "google/gemini-2.5-flash".split("/").pop() ?? "google/gemini-2.5-flash",
		inputModalities: [
			"text",
			"image",
			"video",
			"file"
		],
		outputModalities: ["text"]
	}];
}

export { getDefaultModelId as g, listAllModels as l };
//# sourceMappingURL=models-CGxiajvG.js.map

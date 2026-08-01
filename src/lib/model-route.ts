import type { ModelOption } from '$lib/types';

export type ModelRoute = 'chat' | 'image' | 'video';

export function resolveModelRoute(outputModalities: string[]): ModelRoute {
	if (outputModalities.includes('video')) return 'video';
	if (outputModalities.includes('image') && !outputModalities.includes('text')) return 'image';
	return 'chat';
}

export function resolveRouteForModel(model: Pick<ModelOption, 'outputModalities'> | null | undefined): ModelRoute {
	if (!model) return 'chat';
	return resolveModelRoute(model.outputModalities);
}

export function placeholderForRoute(route: ModelRoute): string {
	switch (route) {
		case 'image':
			return 'Décrivez l’image à générer…';
		case 'video':
			return 'Décrivez la vidéo à générer…';
		default:
			return 'Écrivez votre message…';
	}
}

export function supportsAttachments(model: Pick<ModelOption, 'inputModalities'> | null | undefined): boolean {
	if (!model) return true;
	return model.inputModalities.some((modality) =>
		['image', 'video', 'file', 'audio'].includes(modality)
	);
}

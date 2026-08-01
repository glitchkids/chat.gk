import type {
	AttachmentDto,
	ConversationDetailDto,
	ConversationDto,
	MessageUsageDto,
	ModelOption,
	UploadDto,
	VideoGenerationParams
} from '$lib/types';

export type StreamCallbacks = {
	onToken?: (token: string) => void;
	onAttachment?: (attachment: AttachmentDto) => void;
	signal?: AbortSignal;
};

export type StreamResult = {
	userMessageId?: string;
	assistantMessageId: string;
	content: string;
	attachments: AttachmentDto[];
	usage?: MessageUsageDto;
	aborted?: boolean;
};

async function consumeSseStream(
	response: Response,
	callbacks: StreamCallbacks
): Promise<StreamResult> {
	if (!response.ok || !response.body) {
		throw new Error('Erreur lors du stream');
	}

	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	let buffer = '';
	let result: StreamResult = {
		assistantMessageId: '',
		content: '',
		attachments: []
	};

	while (true) {
		const { done, value } = await reader.read();
		if (done) break;

		buffer += decoder.decode(value, { stream: true });
		const lines = buffer.split('\n\n');
		buffer = lines.pop() ?? '';

		for (const line of lines) {
			if (!line.startsWith('data: ')) continue;
			const payload = JSON.parse(line.slice(6));

			if (payload.type === 'token') {
				callbacks.onToken?.(payload.content);
			} else if (payload.type === 'attachment') {
				callbacks.onAttachment?.(payload.attachment);
			} else if (payload.type === 'done' || payload.type === 'aborted') {
				result = {
					userMessageId: payload.userMessageId,
					assistantMessageId: payload.assistantMessageId,
					content: payload.content,
					attachments: payload.attachments ?? [],
					usage: payload.usage,
					aborted: payload.type === 'aborted'
				};
			} else if (payload.type === 'error') {
				throw new Error(payload.message);
			}
		}
	}

	return result;
}

export async function fetchConversations(): Promise<ConversationDto[]> {
	const response = await fetch('/api/conversations');
	if (!response.ok) throw new Error('Impossible de charger les conversations');
	return response.json();
}

export async function fetchModels(refresh = false): Promise<ModelOption[]> {
	const params = new URLSearchParams();
	if (refresh) params.set('refresh', '1');

	const query = params.toString();
	const response = await fetch(query ? `/api/models?${query}` : '/api/models');
	if (!response.ok) throw new Error('Impossible de charger les modèles');
	const payload = (await response.json()) as { models: ModelOption[] };
	return payload.models;
}

export async function createConversation(model?: string): Promise<ConversationDto> {
	const response = await fetch('/api/conversations', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(model ? { model } : {})
	});
	if (!response.ok) throw new Error('Impossible de créer la conversation');
	return response.json();
}

export async function fetchConversation(id: string): Promise<ConversationDetailDto> {
	const response = await fetch(`/api/conversations/${id}`);
	if (!response.ok) throw new Error('Conversation introuvable');
	return response.json();
}

export async function deleteConversation(id: string) {
	const response = await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
	if (!response.ok) throw new Error('Suppression impossible');
}

export async function updateConversation(
	id: string,
	updates: Partial<{
		title: string;
		model: string;
		systemPrompt: string;
		temperature: number | null;
		maxTokens: number | null;
	}>
) {
	const response = await fetch(`/api/conversations/${id}`, {
		method: 'PATCH',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(updates)
	});
	if (!response.ok) throw new Error('Mise à jour impossible');
	return response.json() as Promise<ConversationDetailDto>;
}

export async function uploadFile(file: File): Promise<UploadDto> {
	const formData = new FormData();
	formData.append('file', file);

	const response = await fetch('/api/uploads', {
		method: 'POST',
		body: formData
	});

	if (!response.ok) {
		const text = await response.text();
		throw new Error(text || "Échec de l'upload");
	}

	return response.json();
}

export async function streamChat(
	conversationId: string,
	content: string,
	attachmentIds: string[],
	callbacks: StreamCallbacks
): Promise<StreamResult> {
	const response = await fetch('/api/chat', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ conversationId, content, attachmentIds }),
		signal: callbacks.signal
	});

	if (response.status === 0 && callbacks.signal?.aborted) {
		return {
			assistantMessageId: '',
			content: '',
			attachments: [],
			aborted: true
		};
	}

	return consumeSseStream(response, callbacks);
}

export async function regenerateMessage(messageId: string, callbacks: StreamCallbacks) {
	const response = await fetch(`/api/messages/${messageId}/regenerate`, {
		method: 'POST',
		signal: callbacks.signal
	});

	return consumeSseStream(response, callbacks);
}

export async function editMessage(
	messageId: string,
	content: string,
	callbacks: StreamCallbacks
) {
	const response = await fetch(`/api/messages/${messageId}`, {
		method: 'PATCH',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ content }),
		signal: callbacks.signal
	});

	return consumeSseStream(response, callbacks);
}

export async function deleteMessage(messageId: string) {
	const response = await fetch(`/api/messages/${messageId}`, { method: 'DELETE' });
	if (!response.ok) throw new Error('Suppression impossible');
}

export async function generateImage(
	conversationId: string,
	prompt: string,
	model: string,
	attachmentIds: string[] = []
) {
	const response = await fetch('/api/images', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ conversationId, prompt, model, attachmentIds })
	});

	if (!response.ok) {
		const text = await response.text();
		throw new Error(text || 'Génération image échouée');
	}

	return response.json();
}

export async function startVideoGeneration(
	conversationId: string,
	prompt: string,
	model: string,
	options?: VideoGenerationParams & { attachmentIds?: string[] }
) {
	const response = await fetch('/api/videos', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			conversationId,
			prompt,
			model,
			attachmentIds: options?.attachmentIds ?? [],
			aspectRatio: options?.aspectRatio,
			duration: options?.duration,
			resolution: options?.resolution
		})
	});

	if (!response.ok) {
		const text = await response.text();
		throw new Error(text || 'Génération vidéo échouée');
	}

	return response.json();
}

export async function pollVideoGeneration(generationId: string) {
	const response = await fetch(`/api/videos/${generationId}`);
	if (!response.ok) {
		const text = await response.text();
		throw new Error(text || 'Polling vidéo échoué');
	}
	return response.json();
}

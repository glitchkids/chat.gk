export type AttachmentKind = 'image' | 'video' | 'file' | 'audio';

export type GenerationStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface AttachmentDto {
	id: string;
	kind: AttachmentKind;
	mimeType: string;
	filename: string;
	url: string;
	size: number;
}

export interface MessageUsageDto {
	promptTokens?: number;
	completionTokens?: number;
	totalTokens?: number;
	costUsd?: number;
}

export interface MessageDto {
	id: string;
	role: 'user' | 'assistant' | 'system';
	content: string;
	createdAt: string;
	attachments: AttachmentDto[];
	usage?: MessageUsageDto;
	generation?: {
		id: string;
		type: 'image' | 'video';
		status: GenerationStatus;
		resultUrl?: string;
		error?: string;
	};
}

export interface ConversationSettingsDto {
	systemPrompt?: string;
	temperature?: number;
	maxTokens?: number;
}

export interface ConversationDto extends ConversationSettingsDto {
	id: string;
	title: string;
	model: string;
	createdAt: string;
	updatedAt: string;
}

export interface ConversationDetailDto extends ConversationDto {
	messages: MessageDto[];
	pendingGenerations: MessageDto[];
}

export interface UploadDto {
	id: string;
	kind: AttachmentKind;
	mimeType: string;
	filename: string;
	url: string;
	size: number;
}

export interface ModelOption {
	id: string;
	label: string;
	description?: string;
	inputModalities: string[];
	outputModalities: string[];
}

export interface VideoGenerationParams {
	aspectRatio?: '16:9' | '9:16' | '1:1';
	duration?: 4 | 8 | 12;
	resolution?: '480p' | '720p' | '1080p';
}

export const DEFAULT_MODEL = 'google/gemini-2.5-flash';
export const DEFAULT_CONVERSATION_TITLE = 'Nouvelle conversation';
export const DEFAULT_TEMPERATURE = 0.7;

import { LanguageModel } from '@effect/ai';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { conversations, messages } from '$lib/server/db/schema';
import { persistStreamFile } from '$lib/server/chat-attachments';
import type { ChatMessage } from '$lib/server/attachments';
import { touchConversation } from '$lib/server/messages';
import { modelDescriptor, getOpenRouterLayer } from '$lib/server/openrouter';
import type { AttachmentDto } from '$lib/types';
import { Effect, Stream } from 'effect';

export type ChatStreamEvent =
	| { type: 'text'; delta: string }
	| { type: 'file'; mediaType: string; data: Uint8Array | string }
	| {
			type: 'finish';
			usage: {
				promptTokens?: number;
				completionTokens?: number;
				totalTokens?: number;
				costUsd?: number;
			};
	  };

export type StreamUsage = {
	promptTokens?: number;
	completionTokens?: number;
	totalTokens?: number;
	costUsd?: number;
};

function buildModelConfig(options?: { temperature?: number | null; maxTokens?: number | null }) {
	const config: Record<string, number> = {};
	if (options?.temperature != null) config.temperature = options.temperature;
	if (options?.maxTokens != null) config.max_tokens = options.maxTokens;
	return config;
}

export async function* streamChatEvents(
	model: string,
	prompt: ChatMessage[],
	options?: { temperature?: number | null; maxTokens?: number | null }
): AsyncGenerator<ChatStreamEvent, void, undefined> {
	const config = buildModelConfig(options);

	const iterable = await Effect.runPromise(
		LanguageModel.streamText({ prompt }).pipe(
			Stream.filter(
				(part) =>
					part.type === 'text-delta' || part.type === 'file' || part.type === 'finish'
			),
			Stream.map((part) => {
				if (part.type === 'text-delta') {
					return { type: 'text' as const, delta: part.delta };
				}

				if (part.type === 'finish') {
					const metadata = part.metadata as
						| { openrouter?: { usage?: { cost?: number } } }
						| undefined;
					const usage = part.usage;
					return {
						type: 'finish' as const,
						usage: {
							promptTokens: usage?.inputTokens ?? undefined,
							completionTokens: usage?.outputTokens ?? undefined,
							totalTokens: usage?.totalTokens ?? undefined,
							costUsd: metadata?.openrouter?.usage?.cost ?? undefined
						}
					};
				}

				return {
					type: 'file' as const,
					mediaType: part.mediaType,
					data: part.data as Uint8Array | string
				};
			}),
			Stream.toAsyncIterableEffect,
			Effect.provide(modelDescriptor(model, config)),
			Effect.provide(getOpenRouterLayer())
		)
	);

	for await (const event of iterable) {
		yield event;
	}
}

export type AssistantStreamResult = {
	content: string;
	attachments: AttachmentDto[];
	usage: StreamUsage;
	aborted: boolean;
};

function resolveAssistantContent(fullContent: string, assistantAttachments: AttachmentDto[]) {
	return (
		fullContent.trim() ||
		(assistantAttachments.length > 0
			? assistantAttachments.some((attachment) => attachment.kind === 'image')
				? 'Image générée'
				: 'Fichier généré'
			: '')
	);
}

export async function runAssistantStream(options: {
	conversationId: string;
	model: string;
	chatMessages: ChatMessage[];
	assistantMessageId: string;
	temperature?: number | null;
	maxTokens?: number | null;
	signal?: AbortSignal;
	send: (payload: Record<string, unknown>) => void;
}): Promise<AssistantStreamResult> {
	const {
		conversationId,
		model,
		chatMessages,
		assistantMessageId,
		temperature,
		maxTokens,
		signal,
		send
	} = options;

	let fullContent = '';
	const assistantAttachments: AttachmentDto[] = [];
	let fileIndex = 0;
	let usage: StreamUsage = {};
	let aborted = false;

	const onAbort = () => {
		aborted = true;
	};

	signal?.addEventListener('abort', onAbort);

	try {
		for await (const event of streamChatEvents(model, chatMessages, { temperature, maxTokens })) {
			if (signal?.aborted) {
				aborted = true;
				break;
			}

			if (event.type === 'text') {
				fullContent += event.delta;
				send({ type: 'token', content: event.delta });
				continue;
			}

			if (event.type === 'finish') {
				usage = event.usage;
				continue;
			}

			const attachment = await persistStreamFile(
				assistantMessageId,
				event.mediaType,
				event.data,
				fileIndex
			);
			fileIndex += 1;
			assistantAttachments.push(attachment);
			send({ type: 'attachment', attachment });
		}
	} catch (err) {
		if (!signal?.aborted) {
			throw err;
		}
		aborted = true;
	} finally {
		signal?.removeEventListener('abort', onAbort);
	}

	const content = resolveAssistantContent(fullContent, assistantAttachments);

	db.update(messages)
		.set({
			content,
			promptTokens: usage.promptTokens ?? null,
			completionTokens: usage.completionTokens ?? null,
			totalTokens: usage.totalTokens ?? null,
			costUsd: usage.costUsd ?? null
		})
		.where(eq(messages.id, assistantMessageId))
		.run();

	touchConversation(conversationId);

	return { content, attachments: assistantAttachments, usage, aborted };
}

export function getConversationGenerationOptions(conversationId: string) {
	const conversation = db
		.select()
		.from(conversations)
		.where(eq(conversations.id, conversationId))
		.get();

	return {
		temperature: conversation?.temperature ?? null,
		maxTokens: conversation?.maxTokens ?? null
	};
}

export async function streamAssistantReply(options: {
	conversationId: string;
	model: string;
	chatMessages: ChatMessage[];
	assistantMessageId: string;
	signal?: AbortSignal;
	send: (payload: Record<string, unknown>) => void;
}) {
	const generationOptions = getConversationGenerationOptions(options.conversationId);
	return runAssistantStream({
		...options,
		temperature: generationOptions.temperature,
		maxTokens: generationOptions.maxTokens
	});
}

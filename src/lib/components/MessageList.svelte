<script lang="ts">
	import MarkdownContent from '$lib/components/MarkdownContent.svelte';
	import ChatImage from '$lib/components/ChatImage.svelte';
	import MessageBubble from '$lib/components/MessageBubble.svelte';
	import Spinner from '$lib/components/Spinner.svelte';
	import type { AttachmentDto, MessageDto } from '$lib/types';

	let {
		messages,
		streaming = false,
		streamingContent = '',
		streamingAttachments = [],
		actionsDisabled = false,
		onregenerate,
		onedit,
		ondelete
	}: {
		messages: MessageDto[];
		streaming?: boolean;
		streamingContent?: string;
		streamingAttachments?: AttachmentDto[];
		actionsDisabled?: boolean;
		onregenerate?: (messageId: string) => void;
		onedit?: (messageId: string, content: string) => void;
		ondelete?: (messageId: string) => void;
	} = $props();

	let container = $state<HTMLElement | null>(null);

	$effect(() => {
		messages;
		streaming;
		streamingContent;
		streamingAttachments;
		container?.scrollTo({
			top: container.scrollHeight,
			behavior: streamingContent ? 'auto' : 'smooth'
		});
	});
</script>

<section class="messages" bind:this={container}>
	<div class="lane">
		{#if messages.length === 0 && !streaming}
			<div class="empty">
				<p class="eyebrow">Démarrer</p>
				<p class="empty-copy body-sm">Envoyez un message pour commencer.</p>
			</div>
		{:else}
			{#each messages as message (message.id)}
				<div
					class="turn"
					class:user={message.role === 'user'}
					class:assistant={message.role === 'assistant'}
				>
					<MessageBubble
						{message}
						disabled={actionsDisabled}
						{onregenerate}
						{onedit}
						{ondelete}
					/>
				</div>
			{/each}

			{#if streaming}
				<div class="turn assistant">
					<article class="streaming">
						<div class="meta">
							<span class="eyebrow accent-label">Assistant</span>
							{#if streamingContent}
								<span class="meta-time live">en cours</span>
							{/if}
						</div>

						<div class="chat-bubble chat-bubble-streaming" class:waiting={!streamingContent && streamingAttachments.length === 0}>
							{#if streamingContent}
								<MarkdownContent content={streamingContent} streaming />
							{/if}

							{#if streamingAttachments.length > 0}
								<div class="attachments">
									{#each streamingAttachments as attachment (attachment.id)}
										{#if attachment.kind === 'image'}
											<ChatImage src={attachment.url} filename={attachment.filename} />
										{:else if attachment.kind === 'video'}
											<!-- svelte-ignore a11y_media_has_caption -->
											<video src={attachment.url} controls preload="metadata"></video>
										{:else if attachment.kind === 'audio'}
											<audio src={attachment.url} controls></audio>
										{:else}
											<a href={attachment.url} target="_blank" rel="noreferrer">{attachment.filename}</a>
										{/if}
									{/each}
								</div>
							{/if}

							{#if !streamingContent && streamingAttachments.length === 0}
								<div class="waiting-row">
									<Spinner size="sm" label="L'assistant réfléchit…" />
									<span class="eyebrow">Connexion au modèle…</span>
								</div>
							{/if}
						</div>
					</article>
				</div>
			{/if}
		{/if}
	</div>
</section>

<style>
	.messages {
		height: 100%;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: var(--spacing-16) var(--layout-gutter) var(--spacing-24);
	}

	@media (max-width: 800px) {
		.messages {
			padding-left: var(--spacing-16);
			padding-right: var(--spacing-16);
		}
	}

	.lane {
		display: flex;
		flex-direction: column;
		gap: var(--spacing-16);
		max-width: var(--lane-max);
		margin: 0 auto;
		min-height: 100%;
	}

	.turn {
		display: flex;
		width: 100%;
	}

	.turn.user {
		justify-content: flex-end;
	}

	.turn.user :global(.message) {
		max-width: min(85%, 28rem);
	}

	.turn.assistant {
		justify-content: flex-start;
	}

	.turn.assistant :global(.message),
	.streaming {
		max-width: min(92%, 34rem);
	}

	.empty {
		margin: auto;
		padding: var(--spacing-24) var(--spacing-16);
		text-align: left;
		max-width: 16rem;
	}

	.empty-copy {
		margin: var(--spacing-8) 0 0;
	}

	.streaming {
		display: grid;
		gap: var(--spacing-8);
		width: 100%;
	}

	.meta {
		display: flex;
		align-items: center;
		gap: var(--spacing-8);
		padding: 0 var(--spacing-8);
	}

	.live {
		color: var(--color-soft-indigo);
	}

	.chat-bubble.waiting {
		padding: var(--spacing-16);
	}

	.attachments {
		display: grid;
		gap: var(--spacing-8);
	}

	.attachments video {
		max-width: min(100%, 420px);
		border-radius: var(--radius-cards);
		border: 1px solid var(--color-slate-edge);
	}

	.waiting-row {
		display: flex;
		align-items: center;
		gap: var(--spacing-16);
	}
</style>

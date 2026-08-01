<script lang="ts">
	import MarkdownContent from '$lib/components/MarkdownContent.svelte';
	import ChatImage from '$lib/components/ChatImage.svelte';
	import { downloadMediaFile } from '$lib/download';
	import { downloadLightboxImage } from '$lib/image-lightbox.svelte';
	import type { MessageDto } from '$lib/types';

	let {
		message,
		disabled = false,
		onregenerate,
		onedit,
		ondelete
	}: {
		message: MessageDto;
		disabled?: boolean;
		onregenerate?: (messageId: string) => void;
		onedit?: (messageId: string, content: string) => void;
		ondelete?: (messageId: string) => void;
	} = $props();

	const isUser = $derived(message.role === 'user');
	const isAssistant = $derived(message.role === 'assistant');
	const canCopy = $derived(Boolean(message.content?.trim()));
	let isEditing = $state(false);
	let editContent = $state('');

	const downloadableImages = $derived.by(() => {
		const images: { src: string; filename: string }[] = [];

		for (const attachment of message.attachments) {
			if (attachment.kind === 'image') {
				images.push({ src: attachment.url, filename: attachment.filename });
			}
		}

		if (
			message.generation?.status === 'completed' &&
			message.generation.type === 'image' &&
			message.generation.resultUrl
		) {
			images.push({
				src: message.generation.resultUrl,
				filename: `generation-${message.generation.id}.png`
			});
		}

		return images;
	});

	const downloadableVideos = $derived.by(() => {
		const videos: { src: string; filename: string }[] = [];

		for (const attachment of message.attachments) {
			if (attachment.kind === 'video') {
				videos.push({ src: attachment.url, filename: attachment.filename });
			}
		}

		if (
			message.generation?.status === 'completed' &&
			message.generation.type === 'video' &&
			message.generation.resultUrl
		) {
			videos.push({
				src: message.generation.resultUrl,
				filename: `generation-${message.generation.id}.mp4`
			});
		}

		return videos;
	});

	const showActions = $derived(
		canCopy ||
			downloadableImages.length > 0 ||
			downloadableVideos.length > 0 ||
			isAssistant ||
			isUser
	);

	const usageLabel = $derived.by(() => {
		const usage = message.usage;
		if (!usage) return '';

		const parts: string[] = [];
		if (usage.totalTokens != null) {
			parts.push(
				usage.totalTokens >= 1000
					? `${(usage.totalTokens / 1000).toFixed(1)}k tokens`
					: `${usage.totalTokens} tokens`
			);
		}
		if (usage.costUsd != null) {
			parts.push(`$${usage.costUsd.toFixed(4)}`);
		}
		return parts.join(' · ');
	});

	let copied = $state(false);
	let copyTimer: ReturnType<typeof setTimeout> | undefined;
	let downloadingKey = $state<string | null>(null);
	let downloadedKey = $state<string | null>(null);
	let downloadTimer: ReturnType<typeof setTimeout> | undefined;

	function mediaKey(media: { src: string; filename: string }) {
		return `${media.src}:${media.filename}`;
	}

	function downloadLabel(filename: string, index: number, total: number) {
		if (total === 1) return 'Télécharger';
		const base = filename.replace(/\.[^.]+$/, '');
		return base.length > 18 ? `Télécharger ${index + 1}` : `Télécharger ${base}`;
	}

	async function copyMessage() {
		if (!message.content?.trim()) return;

		try {
			await navigator.clipboard.writeText(message.content);
			copied = true;
			clearTimeout(copyTimer);
			copyTimer = setTimeout(() => {
				copied = false;
			}, 2000);
		} catch {
			copied = false;
		}
	}

	async function downloadFile(media: { src: string; filename: string }) {
		const key = mediaKey(media);
		if (downloadingKey === key) return;

		downloadingKey = key;

		try {
			if (media.filename.match(/\.(png|jpe?g|webp|gif)$/i)) {
				await downloadLightboxImage(media);
			} else {
				await downloadMediaFile(media.src, media.filename);
			}
			downloadedKey = key;
			clearTimeout(downloadTimer);
			downloadTimer = setTimeout(() => {
				if (downloadedKey === key) downloadedKey = null;
			}, 2000);
		} catch {
			downloadedKey = null;
		} finally {
			downloadingKey = null;
		}
	}

	function startEdit() {
		editContent = message.content;
		isEditing = true;
	}

	function cancelEdit() {
		isEditing = false;
		editContent = '';
	}

	function submitEdit() {
		const content = editContent.trim();
		if (!content) return;
		onedit?.(message.id, content);
		isEditing = false;
	}
</script>

<article class="message reveal-on-hover" class:user={isUser} class:assistant={isAssistant}>
	<div class="meta">
		{#if isAssistant}
			<span class="eyebrow accent-label">Assistant</span>
		{/if}
		<time class="meta-time" datetime={message.createdAt}>
			{new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
		</time>
		{#if usageLabel}
			<span class="meta-time usage">{usageLabel}</span>
		{/if}
	</div>

	<div
		class="chat-bubble"
		class:chat-bubble-user={isUser}
		class:chat-bubble-assistant={isAssistant}
	>
		{#if isEditing}
			<textarea bind:value={editContent} rows="4" class="edit-area"></textarea>
			<div class="edit-actions">
				<button type="button" class="btn-text" onclick={cancelEdit}>Annuler</button>
				<button type="button" class="btn-text accent" onclick={submitEdit} disabled={!editContent.trim()}>
					Enregistrer
				</button>
			</div>
		{:else if message.content}
			{#if isAssistant}
				<MarkdownContent content={message.content} />
			{:else}
				<p class="content">{message.content}</p>
			{/if}
		{/if}

		{#if message.attachments.length > 0}
			<div class="attachments">
				{#each message.attachments as attachment (attachment.id)}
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

		{#if message.generation}
			<div class="generation" data-status={message.generation.status}>
				{#if message.generation.status === 'completed' && message.generation.resultUrl}
					{#if message.generation.type === 'image'}
						<ChatImage
							src={message.generation.resultUrl}
							filename={`generation-${message.generation.id}.png`}
						/>
					{:else}
						<!-- svelte-ignore a11y_media_has_caption -->
						<video src={message.generation.resultUrl} controls preload="metadata"></video>
					{/if}
				{:else if message.generation.status === 'failed'}
					<p class="body-sm">{message.generation.error ?? 'Génération échouée'}</p>
				{:else}
					<p class="body-sm pending">
						<span class="indicator" aria-hidden="true"></span>
						Génération {message.generation.type} en cours…
					</p>
				{/if}
			</div>
		{/if}
	</div>

	{#if showActions && !isEditing}
		<div class="actions">
			{#if canCopy}
				<button
					type="button"
					class="btn-text reveal-target"
					class:is-active={copied}
					onclick={copyMessage}
					disabled={disabled}
					aria-label={copied ? 'Message copié' : 'Copier le message'}
					title={copied ? 'Copié' : 'Copier'}
				>
					<span>{copied ? 'Copié' : 'Copier'}</span>
				</button>
			{/if}

			{#each downloadableImages as image, index (mediaKey(image))}
				{@const key = mediaKey(image)}
				<button
					type="button"
					class="btn-text reveal-target"
					class:is-active={downloadedKey === key}
					onclick={() => downloadFile(image)}
					disabled={disabled || downloadingKey === key}
				>
					<span>{downloadingKey === key ? 'Téléchargement…' : downloadLabel(image.filename, index, downloadableImages.length)}</span>
				</button>
			{/each}

			{#each downloadableVideos as video, index (mediaKey(video))}
				{@const key = mediaKey(video)}
				<button
					type="button"
					class="btn-text reveal-target"
					class:is-active={downloadedKey === key}
					onclick={() => downloadFile(video)}
					disabled={disabled || downloadingKey === key}
				>
					<span>{downloadingKey === key ? 'Téléchargement…' : downloadLabel(video.filename, index, downloadableVideos.length)}</span>
				</button>
			{/each}

			{#if isAssistant && onregenerate}
				<button
					type="button"
					class="btn-text reveal-target"
					onclick={() => onregenerate(message.id)}
					disabled={disabled}
				>
					Régénérer
				</button>
			{/if}

			{#if isUser && onedit}
				<button type="button" class="btn-text reveal-target" onclick={startEdit} disabled={disabled}>
					Modifier
				</button>
			{/if}

			{#if ondelete}
				<button
					type="button"
					class="btn-text reveal-target"
					onclick={() => ondelete(message.id)}
					disabled={disabled}
				>
					Supprimer
				</button>
			{/if}
		</div>
	{/if}
</article>

<style>
	.message {
		display: grid;
		gap: var(--spacing-8);
		max-width: 100%;
	}

	.meta {
		display: flex;
		align-items: center;
		gap: var(--spacing-8);
		padding: 0 var(--spacing-8);
		flex-wrap: wrap;
	}

	.usage {
		color: var(--color-mist);
	}

	.message.user .meta,
	.message.user .actions {
		justify-content: flex-end;
	}

	.message.assistant .meta,
	.message.assistant .actions {
		justify-content: flex-start;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--spacing-8);
		padding: 0 var(--spacing-8);
	}

	.content {
		margin: 0;
		white-space: pre-wrap;
		color: var(--color-bone);
	}

	.edit-area {
		width: 100%;
		min-height: 5rem;
		padding: var(--spacing-8);
		border: 1px solid var(--color-slate-edge);
		border-radius: var(--radius-inputs);
		background: var(--surface-elevated);
		color: var(--color-bone);
		resize: vertical;
	}

	.edit-actions {
		display: flex;
		justify-content: flex-end;
		gap: var(--spacing-8);
		margin-top: var(--spacing-8);
	}

	.accent {
		color: var(--color-soft-indigo);
	}

	.attachments,
	.generation {
		display: grid;
		gap: var(--spacing-8);
	}

	video {
		max-width: min(100%, 420px);
		border-radius: var(--radius-cards);
		border: 1px solid var(--color-slate-edge);
	}

	.pending {
		display: flex;
		align-items: center;
		gap: var(--spacing-8);
	}

	.indicator {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--color-soft-indigo);
		flex-shrink: 0;
	}
</style>

<script lang="ts">
	import { openImageLightbox } from '$lib/image-lightbox.svelte';

	let {
		src,
		alt = '',
		filename
	}: {
		src: string;
		alt?: string;
		filename: string;
	} = $props();
</script>

<button
	type="button"
	class="chat-image-trigger"
	onclick={() => openImageLightbox(src, filename)}
	aria-label={`Ouvrir ${filename} en plein écran`}
>
	<img {src} alt={alt || filename} loading="lazy" />
	<span class="zoom-hint" aria-hidden="true">
		<svg viewBox="0 0 16 16">
			<path
				d="M6.5 11a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Z"
				stroke="currentColor"
				stroke-width="1.25"
				fill="none"
			/>
			<path d="M10 10l3.5 3.5" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" />
			<path d="M6.5 4.5v3M5 6h3" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" />
		</svg>
	</span>
</button>

<style>
	.chat-image-trigger {
		position: relative;
		display: block;
		padding: 0;
		border: none;
		background: transparent;
		cursor: zoom-in;
		border-radius: var(--radius-cards);
		overflow: hidden;
		max-width: min(100%, 420px);
	}

	.chat-image-trigger:focus-visible {
		outline: none;
	}

	.chat-image-trigger:focus-visible img {
		border-color: var(--color-soft-indigo);
	}

	.chat-image-trigger img {
		display: block;
		width: 100%;
		max-width: min(100%, 420px);
		border-radius: var(--radius-cards);
		border: 1px solid var(--color-slate-edge);
		transition: border-color var(--transition-fast), transform var(--transition-fast);
	}

	.chat-image-trigger:hover img,
	.chat-image-trigger:focus-visible img {
		border-color: color-mix(in srgb, var(--color-soft-indigo) 45%, var(--color-slate-edge));
	}

	.zoom-hint {
		position: absolute;
		right: var(--spacing-8);
		bottom: var(--spacing-8);
		display: grid;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: var(--radius-tags);
		background: color-mix(in srgb, var(--color-carbon) 72%, transparent);
		border: 1px solid var(--color-slate-edge);
		color: var(--color-bone);
		opacity: 0;
		transform: translateY(4px);
		transition:
			opacity var(--transition-fast),
			transform var(--transition-fast);
	}

	.chat-image-trigger:hover .zoom-hint,
	.chat-image-trigger:focus-visible .zoom-hint {
		opacity: 1;
		transform: translateY(0);
	}

	.zoom-hint svg {
		width: 0.9rem;
		height: 0.9rem;
	}

	@media (prefers-reduced-motion: reduce) {
		.chat-image-trigger img,
		.zoom-hint {
			transition: none;
		}
	}
</style>

<script lang="ts">
	import { onMount } from 'svelte';
	import {
		closeImageLightbox,
		downloadLightboxImage,
		imageLightbox
	} from '$lib/image-lightbox.svelte';

	let dialog = $state<HTMLDialogElement | null>(null);
	let downloading = $state(false);
	let downloadError = $state('');

	const isOpen = $derived(imageLightbox.image !== null);

	$effect(() => {
		if (!dialog) return;

		if (isOpen && !dialog.open) {
			dialog.showModal();
			downloadError = '';
			return;
		}

		if (!isOpen && dialog.open) {
			dialog.close();
		}
	});

	onMount(() => {
		const handleKeydown = (event: KeyboardEvent) => {
			if (event.key === 'Escape' && isOpen) {
				closeImageLightbox();
			}
		};

		window.addEventListener('keydown', handleKeydown);
		return () => window.removeEventListener('keydown', handleKeydown);
	});

	function handleClose() {
		closeImageLightbox();
	}

	function handleBackdropClick(event: MouseEvent) {
		if (event.target === dialog) {
			handleClose();
		}
	}

	async function handleDownload() {
		if (!imageLightbox.image || downloading) return;

		downloading = true;
		downloadError = '';

		try {
			await downloadLightboxImage(imageLightbox.image);
		} catch {
			downloadError = 'Le téléchargement a échoué. Réessayez.';
		} finally {
			downloading = false;
		}
	}
</script>

<dialog
	bind:this={dialog}
	class="lightbox"
	aria-labelledby="lightbox-title"
	onclick={handleBackdropClick}
	onclose={handleClose}
>
	{#if imageLightbox.image}
		<div class="stage" role="document">
			<header class="toolbar">
				<div class="meta">
					<p id="lightbox-title" class="filename">{imageLightbox.image.filename}</p>
					<p class="eyebrow">Aperçu plein écran</p>
				</div>

				<div class="actions">
					<button
						type="button"
						class="btn-text"
						onclick={handleDownload}
						disabled={downloading}
						aria-busy={downloading}
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path
								d="M8 2.5v7M5.5 7 8 9.5 10.5 7"
								stroke="currentColor"
								stroke-width="1.25"
								stroke-linecap="round"
								stroke-linejoin="round"
								fill="none"
							/>
							<path
								d="M3.5 11.5v1a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-1"
								stroke="currentColor"
								stroke-width="1.25"
								stroke-linecap="round"
								fill="none"
							/>
						</svg>
						<span>{downloading ? 'Téléchargement…' : 'Télécharger'}</span>
					</button>

					<button type="button" class="btn-icon" onclick={handleClose} aria-label="Fermer">
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path
								d="M4.5 4.5l7 7M11.5 4.5l-7 7"
								stroke="currentColor"
								stroke-width="1.25"
								stroke-linecap="round"
							/>
						</svg>
					</button>
				</div>
			</header>

			{#if downloadError}
				<p class="error body-sm" role="status">{downloadError}</p>
			{/if}

			<figure class="frame">
				<img src={imageLightbox.image.src} alt={imageLightbox.image.filename} />
			</figure>
		</div>
	{/if}
</dialog>

<style>
	.lightbox {
		margin: 0;
		padding: 0;
		border: none;
		width: 100vw;
		max-width: 100vw;
		height: 100vh;
		max-height: 100vh;
		background: color-mix(in srgb, var(--color-pure-black) 88%, transparent);
		backdrop-filter: blur(10px);
	}

	.lightbox::backdrop {
		background: color-mix(in srgb, var(--color-pure-black) 72%, transparent);
	}

	.stage {
		position: relative;
		display: grid;
		grid-template-rows: auto 1fr;
		gap: var(--spacing-16);
		width: min(100%, 72rem);
		height: 100%;
		margin: 0 auto;
		padding: var(--spacing-24);
		box-sizing: border-box;
	}

	.toolbar {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--spacing-16);
		padding: var(--spacing-16);
		border: 1px solid var(--color-slate-edge);
		border-radius: var(--radius-cards);
		background: color-mix(in srgb, var(--color-graphite) 92%, transparent);
	}

	.meta {
		min-width: 0;
	}

	.filename {
		margin: 0;
		font-family: var(--font-jetbrains-mono);
		font-size: var(--text-body-sm);
		line-height: var(--leading-body-sm);
		color: var(--color-bone);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.meta .eyebrow {
		margin: var(--spacing-8) 0 0;
	}

	.actions {
		display: flex;
		align-items: center;
		gap: var(--spacing-8);
		flex-shrink: 0;
	}

	.error {
		margin: 0;
		padding: 0 var(--spacing-8);
		color: #ff8f8f;
	}

	.frame {
		display: grid;
		place-items: center;
		min-height: 0;
		margin: 0;
		padding: var(--spacing-16);
		border: 1px solid var(--color-slate-edge);
		border-radius: var(--radius-cards);
		background:
			linear-gradient(color-mix(in srgb, var(--color-iron) 18%, transparent) 1px, transparent 1px),
			linear-gradient(
				90deg,
				color-mix(in srgb, var(--color-iron) 18%, transparent) 1px,
				transparent 1px
			),
			var(--color-carbon);
		background-size: 48px 48px;
	}

	.frame img {
		max-width: 100%;
		max-height: calc(100vh - 11rem);
		object-fit: contain;
		border-radius: var(--radius-tags);
		border: 1px solid var(--color-slate-edge);
	}

	@media (max-width: 640px) {
		.stage {
			padding: var(--spacing-16);
		}

		.toolbar {
			flex-direction: column;
			align-items: stretch;
		}

		.actions {
			justify-content: space-between;
		}

		.frame img {
			max-height: calc(100vh - 13rem);
		}
	}
</style>

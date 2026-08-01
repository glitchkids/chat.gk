<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { UploadDto } from '$lib/types';
	import { uploadFile } from '$lib/api';

	let {
		pendingUploads,
		onUpload,
		onRemove,
		disabled = false,
		children
	}: {
		pendingUploads: UploadDto[];
		onUpload: (upload: UploadDto) => void;
		onRemove: (id: string) => void;
		disabled?: boolean;
		children: Snippet;
	} = $props();

	let fileInput = $state<HTMLInputElement | null>(null);
	let uploading = $state(false);
	let error = $state('');

	async function handleFiles(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const files = input.files;
		if (!files?.length) return;

		uploading = true;
		error = '';

		try {
			for (const file of Array.from(files)) {
				const uploaded = await uploadFile(file);
				onUpload(uploaded);
			}
		} catch (err) {
			error = err instanceof Error ? err.message : "Échec de l'upload";
		} finally {
			uploading = false;
			input.value = '';
		}
	}

	function openPicker() {
		fileInput?.click();
	}
</script>

<div class="composer">
	{#if pendingUploads.length > 0}
		<ul class="pending">
			{#each pendingUploads as upload (upload.id)}
				<li>
					<span class="filename">{upload.filename}</span>
					<button
						type="button"
						class="btn-icon remove"
						onclick={() => onRemove(upload.id)}
						{disabled}
						aria-label="Retirer le fichier"
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path
								d="M4 4l8 8M12 4l-8 8"
								stroke="currentColor"
								stroke-width="1.5"
								stroke-linecap="round"
							/>
						</svg>
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	{#if error}
		<p class="body-sm">{error}</p>
	{/if}

	{#if uploading}
		<p class="eyebrow accent-label">Upload en cours</p>
	{/if}

	<div class="dock shell" class:disabled>
		<button
			type="button"
			class="btn-icon attach"
			onclick={openPicker}
			{disabled}
			aria-label="Joindre un fichier"
			title="Joindre un fichier"
		>
			<svg viewBox="0 0 16 16" aria-hidden="true">
				<path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
			</svg>
		</button>
		<input
			bind:this={fileInput}
			type="file"
			multiple
			accept="image/*,video/*,audio/*,.pdf"
			class="sr-only"
			onchange={handleFiles}
		/>
		<div class="prompt-slot">
			{@render children()}
		</div>
	</div>
</div>

<style>
	.composer {
		display: grid;
		gap: var(--spacing-8);
		max-width: var(--lane-max);
		margin: 0 auto;
	}

	.pending {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--spacing-8);
	}

	.pending li {
		display: flex;
		align-items: center;
		gap: var(--spacing-8);
		max-width: 100%;
		padding: 2px 2px 2px var(--spacing-8);
		border: 1px solid var(--color-iron);
		border-radius: var(--radius-navpills);
		background: var(--surface-elevated);
	}

	.filename {
		font-size: var(--text-caption);
		line-height: var(--leading-caption);
		color: var(--color-bone);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 12rem;
	}

	.remove {
		width: 1.5rem;
		height: 1.5rem;
	}

	.remove svg {
		width: 0.75rem;
		height: 0.75rem;
	}

	.dock {
		display: grid;
		grid-template-columns: auto 1fr;
		align-items: end;
		gap: var(--spacing-8);
		padding: var(--spacing-8);
	}

	.dock.disabled {
		opacity: 0.72;
	}

	.attach {
		margin-bottom: 2px;
	}

	.attach:hover:not(:disabled) {
		color: var(--color-bone);
		background: var(--color-iron);
	}

	.prompt-slot {
		display: flex;
		align-items: flex-end;
		gap: var(--spacing-8);
		min-width: 0;
	}

	.prompt-slot :global(textarea) {
		flex: 1;
		min-width: 0;
		min-height: 2rem;
		max-height: 8rem;
		padding: var(--spacing-8) 0;
		border: none;
		background: transparent;
		resize: none;
		field-sizing: content;
		line-height: var(--leading-body-sm);
		color: var(--color-bone);
	}

	.prompt-slot :global(textarea::placeholder) {
		color: var(--color-mist);
	}

	.prompt-slot :global(textarea:focus) {
		outline: none;
	}

	.prompt-slot :global(textarea:disabled) {
		color: var(--color-mist);
		cursor: not-allowed;
	}

	.prompt-slot :global(.send) {
		margin-bottom: 2px;
	}
</style>

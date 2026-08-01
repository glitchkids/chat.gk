<script lang="ts">
	import { tick } from 'svelte';
	import { fuzzyFilter, highlightParts } from '$lib/fuzzy';
	import type { ModelOption } from '$lib/types';

	let {
		models,
		value,
		loading = false,
		refreshing = false,
		onselect,
		onrefresh
	}: {
		models: ModelOption[];
		value: string;
		loading?: boolean;
		refreshing?: boolean;
		onselect: (modelId: string) => void;
		onrefresh?: () => void;
	} = $props();

	let root = $state<HTMLElement | null>(null);
	let searchInput = $state<HTMLInputElement | null>(null);
	let listboxId = `model-listbox-${Math.random().toString(36).slice(2, 9)}`;
	let open = $state(false);
	let query = $state('');
	let activeIndex = $state(0);

	const selectedModel = $derived(models.find((model) => model.id === value) ?? null);
	const busy = $derived(loading || refreshing);
	const filteredModels = $derived(
		fuzzyFilter(models, query, (model) => `${model.label} ${model.id}`, 80)
	);

	$effect(() => {
		query;
		filteredModels;
		activeIndex = 0;
	});

	$effect(() => {
		if (!open) return;

		const handlePointerDown = (event: MouseEvent) => {
			if (!root?.contains(event.target as Node)) {
				closePicker();
			}
		};

		document.addEventListener('mousedown', handlePointerDown);
		return () => document.removeEventListener('mousedown', handlePointerDown);
	});

	function modelText(model: ModelOption) {
		return `${model.label} ${model.id}`;
	}

	async function openPicker() {
		if (busy) return;
		open = true;
		query = '';
		await tick();
		searchInput?.focus();
	}

	function closePicker() {
		open = false;
		query = '';
		activeIndex = 0;
	}

	function selectModel(model: ModelOption) {
		onselect(model.id);
		closePicker();
	}

	function handleInputKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			open = true;
			activeIndex = Math.min(activeIndex + 1, Math.max(filteredModels.length - 1, 0));
			return;
		}

		if (event.key === 'ArrowUp') {
			event.preventDefault();
			activeIndex = Math.max(activeIndex - 1, 0);
			return;
		}

		if (event.key === 'Enter' && open && filteredModels[activeIndex]) {
			event.preventDefault();
			selectModel(filteredModels[activeIndex]);
			return;
		}

		if (event.key === 'Escape') {
			event.preventDefault();
			closePicker();
			searchInput?.blur();
		}
	}
</script>

<div class="model-selector" bind:this={root}>
	<div class="combobox" class:open>
		<div class="search-shell shell">
			<span class="shell-label eyebrow">
				Modèle{#if models.length > 0}<span class="count"> · {models.length}</span>{/if}
			</span>
			<span class="shell-divider" aria-hidden="true"></span>
			<span class="search-icon" aria-hidden="true">⌕</span>
			<input
				bind:this={searchInput}
				class="input-field search-input"
				type="search"
				role="combobox"
				aria-expanded={open}
				aria-controls={listboxId}
				aria-autocomplete="list"
				aria-label="Rechercher un modèle"
				placeholder={loading ? 'Chargement…' : selectedModel?.label ?? 'Rechercher…'}
				bind:value={query}
				disabled={busy}
				onfocus={openPicker}
				onkeydown={handleInputKeydown}
			/>
			{#if onrefresh}
				<button
					type="button"
					class="btn-icon refresh"
					onclick={onrefresh}
					disabled={busy}
					aria-label="Actualiser la liste des modèles"
					title="Actualiser la liste des modèles"
				>
					{refreshing ? '…' : '↻'}
				</button>
			{/if}
			<button
				type="button"
				class="btn-icon toggle"
				onclick={() => (open ? closePicker() : openPicker())}
				disabled={busy}
				aria-label={open ? 'Fermer la liste' : 'Ouvrir la liste'}
			>
				{open ? '▴' : '▾'}
			</button>
		</div>

		{#if open && !busy}
			<ul class="results surface-elevated" id={listboxId} role="listbox" aria-label="Modèles disponibles">
				{#if filteredModels.length === 0}
					<li class="empty" role="presentation">Aucun modèle trouvé</li>
				{:else}
					{#each filteredModels as model, index (model.id)}
						<li role="presentation">
							<button
								type="button"
								class="result"
								class:active={index === activeIndex}
								class:selected={model.id === value}
								class:active-bar={model.id === value}
								role="option"
								aria-selected={model.id === value}
								onmouseenter={() => (activeIndex = index)}
								onclick={() => selectModel(model)}
							>
								<span class="result-label">
									{#each highlightParts(model.label, query) as part, partIndex (partIndex)}
										{#if part.match}<mark>{part.text}</mark>{:else}{part.text}{/if}
									{/each}
								</span>
								<span class="result-id">
									{#each highlightParts(model.id, query) as part, partIndex (partIndex)}
										{#if part.match}<mark>{part.text}</mark>{:else}{part.text}{/if}
									{/each}
								</span>
							</button>
						</li>
					{/each}
				{/if}
			</ul>
			{#if query.trim() && filteredModels.length >= 80}
				<p class="hint eyebrow">Affichage limité aux 80 meilleurs résultats — affinez votre recherche</p>
			{/if}
		{/if}
	</div>

</div>

<style>
	.model-selector {
		display: grid;
		gap: var(--spacing-8);
		min-width: min(100%, 420px);
		flex-shrink: 0;
	}

	.shell-label {
		margin: 0;
		white-space: nowrap;
	}

	.count {
		color: var(--color-ash);
	}

	.combobox {
		position: relative;
		display: grid;
		gap: var(--spacing-8);
	}

	.search-shell {
		display: grid;
		grid-template-columns: auto 1px auto 1fr auto auto;
		align-items: center;
		gap: var(--spacing-8);
		padding: var(--spacing-8) var(--spacing-8) var(--spacing-8) var(--spacing-16);
		background: var(--surface-card);
	}

	.shell-divider {
		width: 1px;
		height: 1rem;
		background: var(--color-iron);
	}

	.combobox.open .search-shell {
		border-color: var(--focus-border);
	}

	.search-icon {
		color: var(--color-ash);
		font-size: var(--text-body-sm);
		line-height: 1;
	}

	.search-input {
		border: none;
		background: transparent;
		padding: 0;
		min-width: 0;
	}

	.search-input:focus {
		outline: none;
	}

	.refresh,
	.toggle {
		width: 1.5rem;
		height: 1.5rem;
		font-size: var(--text-body-sm);
		line-height: 1;
	}

	.results {
		position: absolute;
		top: calc(100% + var(--spacing-8));
		left: 0;
		right: 0;
		z-index: 20;
		max-height: 18rem;
		overflow-y: auto;
		margin: 0;
		padding: var(--spacing-8);
		list-style: none;
	}

	.result {
		width: 100%;
		display: grid;
		gap: 2px;
		padding: var(--spacing-8) var(--spacing-16);
		border: 1px solid transparent;
		border-radius: var(--radius-cards);
		background: transparent;
		color: inherit;
		text-align: left;
	}

	.result:hover,
	.result.active {
		background: var(--surface-card);
		border-color: var(--color-iron);
	}

	.result.selected.active-bar {
		border-color: var(--color-iron);
	}

	.result-label {
		font-size: var(--text-body-sm);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-body-sm);
	}

	.result-id {
		font-family: var(--font-jetbrains-mono);
		font-size: var(--text-caption);
		line-height: var(--leading-caption);
		letter-spacing: var(--tracking-caption);
		color: var(--color-ash);
		text-transform: lowercase;
	}

	.result mark {
		padding: 0;
		border-radius: 2px;
		background: color-mix(in srgb, var(--color-soft-indigo) 28%, transparent);
		color: var(--color-bone);
	}

	.empty {
		padding: var(--spacing-16);
		color: var(--color-ash);
		font-size: var(--text-body-sm);
	}

	.hint {
		margin: 0;
		color: var(--color-mist);
	}

	@media (prefers-reduced-motion: no-preference) {
		.results {
			animation: reveal 120ms ease-out;
		}
	}

	@keyframes reveal {
		from {
			opacity: 0;
			transform: translateY(-4px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
</style>

<script lang="ts">
	import { onMount } from 'svelte';
	import { fuzzyFilter } from '$lib/fuzzy';
	import type { ConversationDto } from '$lib/types';
	import { APP_VERSION } from '$lib/version';

	let {
		conversations,
		activeId,
		collapsed = false,
		onToggle,
		onSelect,
		onCreate,
		onDelete,
		onrename
	}: {
		conversations: ConversationDto[];
		activeId: string | null;
		collapsed?: boolean;
		onToggle?: () => void;
		onSelect: (id: string) => void;
		onCreate: () => void;
		onDelete: (id: string) => void;
		onrename?: (id: string, title: string) => void | Promise<void>;
	} = $props();

	let isDesktop = $state(true);
	let search = $state('');
	let editingId = $state<string | null>(null);
	let editingTitle = $state('');

	const filteredConversations = $derived(
		fuzzyFilter(
			conversations,
			search,
			(conversation) => `${conversation.title} ${conversation.model}`
		)
	);

	onMount(() => {
		const query = window.matchMedia('(min-width: 801px)');
		const update = () => {
			isDesktop = query.matches;
		};
		update();
		query.addEventListener('change', update);
		return () => query.removeEventListener('change', update);
	});

	function modelSlug(model: string) {
		return model.split('/').pop() ?? model;
	}

	function conversationMark(title: string) {
		const trimmed = title.trim();
		if (!trimmed) return '?';
		return trimmed.charAt(0).toUpperCase();
	}

	function startRename(conversation: ConversationDto, event: MouseEvent) {
		event.stopPropagation();
		editingId = conversation.id;
		editingTitle = conversation.title;
	}

	async function commitRename(conversationId: string) {
		const title = editingTitle.trim();
		editingId = null;
		if (!title) return;
		await onrename?.(conversationId, title);
	}
</script>

<aside class="sidebar" class:collapsed={collapsed && isDesktop}>
	{#if isDesktop}
		<button
			type="button"
			class="collapse-toggle"
			onclick={onToggle}
			aria-label={collapsed ? 'Déplier la barre latérale' : 'Replier la barre latérale'}
			title={collapsed ? 'Déplier' : 'Replier'}
		>
			<svg viewBox="0 0 16 16" aria-hidden="true" class:flip={collapsed}>
				<path
					d="M10 4L6 8l4 4"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					fill="none"
				/>
			</svg>
		</button>
	{/if}

	<header class="brand">
		<h1 title={collapsed && isDesktop ? `chat.gk v${APP_VERSION}` : undefined}>
			{collapsed && isDesktop ? 'gk' : 'chat.gk'}
		</h1>
	</header>

	<div class="create-row">
		<button
			type="button"
			class="create-btn btn-ghost"
			onclick={onCreate}
			aria-label="Nouvelle conversation"
			title="Nouvelle conversation"
		>
			<svg viewBox="0 0 16 16" aria-hidden="true">
				<path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
			</svg>
			{#if !collapsed || !isDesktop}
				<span>Nouvelle conversation</span>
			{/if}
		</button>
	</div>

	{#if !collapsed || !isDesktop}
		<section class="conversations-panel" aria-label="Conversations">
			<div class="rule" aria-hidden="true"></div>

			<div class="list-head">
				<p class="eyebrow">Conversations</p>
				{#if conversations.length > 0}
					<span class="meta-time">{filteredConversations.length}</span>
				{/if}
			</div>

			<label class="search-shell">
				<span class="search-icon" aria-hidden="true">⌕</span>
				<input
					class="search-input"
					type="search"
					placeholder="Rechercher…"
					bind:value={search}
				/>
			</label>

			<ul class="list">
				{#if conversations.length === 0}
					<li class="empty">
						<p class="empty-title">Aucune conversation</p>
						<p class="empty-hint body-sm">Créez-en une pour commencer.</p>
					</li>
				{:else if filteredConversations.length === 0}
					<li class="empty">
						<p class="empty-title">Aucun résultat</p>
						<p class="empty-hint body-sm">Essayez un autre terme de recherche.</p>
					</li>
				{:else}
					{#each filteredConversations as conversation (conversation.id)}
						<li class="reveal-on-hover" class:active={conversation.id === activeId}>
							{#if editingId === conversation.id}
								<input
									class="rename-input"
									bind:value={editingTitle}
									onkeydown={(event) => {
										if (event.key === 'Enter') commitRename(conversation.id);
										if (event.key === 'Escape') editingId = null;
									}}
									onblur={() => commitRename(conversation.id)}
								/>
							{:else}
								<button
									type="button"
									class="conversation"
									onclick={() => onSelect(conversation.id)}
									ondblclick={(event) => startRename(conversation, event)}
									title="Double-clic pour renommer"
								>
									<span class="title">{conversation.title}</span>
									<span class="model">{modelSlug(conversation.model)}</span>
								</button>
							{/if}
							<button
								type="button"
								class="btn-icon reveal-target delete"
								aria-label="Supprimer la conversation"
								onclick={() => onDelete(conversation.id)}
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
				{/if}
			</ul>
		</section>
	{:else}
		<ul class="list compact">
			{#each filteredConversations as conversation (conversation.id)}
				<li class="reveal-on-hover" class:active={conversation.id === activeId}>
					<button
						type="button"
						class="conversation compact"
						onclick={() => onSelect(conversation.id)}
						title={`${conversation.title} · ${modelSlug(conversation.model)}`}
					>
						<span class="mark" aria-hidden="true">{conversationMark(conversation.title)}</span>
						<span class="sr-only">{conversation.title}</span>
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	{#if !collapsed || !isDesktop}
		<footer class="version-foot">
			<span class="meta-time" aria-label="Version {APP_VERSION}">v{APP_VERSION}</span>
		</footer>
	{/if}
</aside>

<style>
	.sidebar {
		position: relative;
		display: grid;
		grid-template-rows: auto auto minmax(0, 1fr) auto;
		gap: var(--spacing-16);
		padding: var(--spacing-16);
		border-right: 1px solid var(--color-iron);
		background: var(--surface-canvas);
		width: 100%;
		min-width: 0;
		height: 100%;
		min-height: 0;
		overflow: hidden;
		transition:
			padding var(--transition-fast),
			gap var(--transition-fast);
	}

	.sidebar.collapsed {
		grid-template-rows: auto auto minmax(0, 1fr);
		gap: var(--spacing-8);
		padding: var(--spacing-8);
		align-content: start;
	}

	.sidebar.collapsed .brand {
		display: flex;
		justify-content: center;
		padding: var(--spacing-8) 0 0;
	}

	.conversations-panel {
		display: flex;
		flex-direction: column;
		gap: var(--spacing-8);
		min-height: 0;
		overflow: hidden;
	}

	.brand h1 {
		margin: 0;
		font-size: var(--text-body-sm);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-body-sm);
		letter-spacing: var(--tracking-body-sm);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.sidebar.collapsed .brand h1 {
		text-align: center;
		font-family: var(--font-jetbrains-mono);
		font-size: var(--text-caption);
		letter-spacing: var(--tracking-caption);
		color: var(--color-ash);
	}

	.version-foot {
		padding-top: var(--spacing-8);
		border-top: 1px solid var(--color-iron);
	}

	.version-foot .meta-time {
		color: var(--color-mist);
	}

	.sidebar.collapsed .create-row {
		justify-content: center;
	}

	.sidebar.collapsed .create-btn {
		width: 2rem;
		height: 2rem;
		padding: 0;
		justify-content: center;
	}

	.sidebar.collapsed .list.compact {
		padding-top: var(--spacing-8);
	}

	.collapse-toggle {
		position: absolute;
		top: 50%;
		right: 0;
		z-index: 4;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.25rem;
		height: 2.75rem;
		border: 1px solid var(--color-iron);
		border-right: none;
		border-radius: var(--radius-tags) 0 0 var(--radius-tags);
		background: var(--surface-card);
		color: var(--color-mist);
		padding: 0;
		transform: translateY(-50%);
		transition:
			color var(--transition-fast),
			border-color var(--transition-fast),
			background var(--transition-fast);
	}

	.collapse-toggle:hover {
		color: var(--color-bone);
		border-color: var(--color-slate-edge);
		background: var(--surface-elevated);
	}

	.collapse-toggle:focus-visible {
		outline: none;
		border-color: var(--focus-border);
	}

	.collapse-toggle svg {
		width: 0.875rem;
		height: 0.875rem;
		transition: transform var(--transition-fast);
	}

	.collapse-toggle svg.flip {
		transform: rotate(180deg);
	}

	.create-row {
		display: flex;
	}

	.create-btn {
		width: 100%;
	}

	.create-btn svg {
		width: 0.875rem;
		height: 0.875rem;
		flex-shrink: 0;
	}

	.list-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--spacing-8);
	}

	.list-head .eyebrow {
		margin: 0;
	}

	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		display: grid;
		gap: 2px;
		align-content: start;
		overscroll-behavior: contain;
	}

	.list.compact {
		gap: var(--spacing-8);
		align-content: start;
	}

	.empty {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		gap: 4px;
		min-height: 6rem;
		padding: var(--spacing-16) var(--spacing-8);
	}

	.empty-title {
		margin: 0;
		font-size: var(--text-body-sm);
		font-weight: var(--font-weight-medium);
		color: var(--text-secondary);
	}

	.empty-hint {
		margin: 0;
		color: var(--color-mist);
	}

	.list li {
		position: relative;
		border-radius: var(--radius-cards);
	}

	.conversation {
		width: 100%;
		border: 1px solid transparent;
		background: transparent;
		color: inherit;
		text-align: left;
		border-radius: var(--radius-cards);
		padding: var(--spacing-8) 2.25rem var(--spacing-8) var(--spacing-8);
		transition:
			background var(--transition-fast),
			border-color var(--transition-fast);
	}

	.conversation.compact {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		width: 2rem;
		height: 2rem;
		margin: 0 auto;
	}

	.conversation:hover {
		background: color-mix(in srgb, var(--surface-elevated) 80%, transparent);
	}

	.list li.active .conversation {
		background: var(--surface-card);
		border-color: var(--color-iron);
		box-shadow: inset var(--accent-bar) 0 0 var(--color-soft-indigo);
	}

	.list.compact li.active .conversation {
		background: var(--surface-card);
		border-color: var(--color-iron);
		color: var(--color-bone);
	}

	.mark {
		font-family: var(--font-jetbrains-mono);
		font-size: var(--text-caption);
		font-weight: var(--font-weight-medium);
		line-height: 1;
	}

	.title {
		display: block;
		font-size: var(--text-body-sm);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-body-sm);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.model {
		display: block;
		margin-top: 4px;
		font-family: var(--font-jetbrains-mono);
		font-size: var(--text-caption);
		line-height: var(--leading-caption);
		letter-spacing: var(--tracking-caption);
		color: var(--color-mist);
		text-transform: lowercase;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.delete {
		position: absolute;
		top: 50%;
		right: 6px;
		transform: translateY(-50%);
		width: 1.5rem;
		height: 1.5rem;
	}

	.delete svg {
		width: 0.75rem;
		height: 0.75rem;
	}

	.search-shell {
		display: flex;
		align-items: center;
		gap: var(--spacing-8);
		flex-shrink: 0;
		padding: 0 var(--spacing-8);
		border: 1px solid var(--color-iron);
		border-radius: var(--radius-inputs);
		background: var(--surface-elevated);
		transition: border-color var(--transition-fast);
	}

	.search-shell:focus-within {
		border-color: var(--focus-border);
	}

	.search-icon {
		color: var(--color-mist);
		font-size: var(--text-body-sm);
		flex-shrink: 0;
	}

	.search-input {
		border: none;
		background: transparent;
		padding: var(--spacing-8) 0;
		width: 100%;
		min-width: 0;
		color: inherit;
	}

	.search-input:focus {
		outline: none;
	}

	.search-input::placeholder {
		color: var(--color-mist);
	}

	.rename-input {
		width: 100%;
		padding: var(--spacing-8);
		border: 1px solid var(--color-soft-indigo);
		border-radius: var(--radius-cards);
		background: var(--surface-elevated);
	}

	@media (max-width: 800px) {
		.sidebar {
			border-right: none;
			border-bottom: 1px solid var(--color-iron);
			grid-template-rows: auto auto auto;
		}

		.conversations-panel {
			max-height: 12rem;
		}
	}
</style>

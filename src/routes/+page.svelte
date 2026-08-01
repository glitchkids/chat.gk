<script lang="ts">
	import { onMount } from 'svelte';
	import AttachmentComposer from '$lib/components/AttachmentComposer.svelte';
	import ConversationSidebar from '$lib/components/ConversationSidebar.svelte';
	import MessageList from '$lib/components/MessageList.svelte';
	import ModelSelector from '$lib/components/ModelSelector.svelte';
	import SettingsPanel from '$lib/components/SettingsPanel.svelte';
	import Spinner from '$lib/components/Spinner.svelte';
	import {
		createConversation,
		deleteConversation,
		deleteMessage,
		editMessage,
		fetchConversation,
		fetchConversations,
		fetchModels,
		generateImage,
		pollVideoGeneration,
		regenerateMessage,
		startVideoGeneration,
		streamChat,
		updateConversation
	} from '$lib/api';
	import { conversationToMarkdown, downloadMarkdown } from '$lib/export';
	import {
		placeholderForRoute,
		resolveRouteForModel,
		supportsAttachments
	} from '$lib/model-route';
	import type {
		AttachmentDto,
		ConversationDetailDto,
		ConversationDto,
		MessageDto,
		ModelOption,
		UploadDto,
		VideoGenerationParams
	} from '$lib/types';
	import { DEFAULT_MODEL } from '$lib/types';

	let conversations = $state<ConversationDto[]>([]);
	let activeConversation = $state<ConversationDetailDto | null>(null);
	let messages = $state<MessageDto[]>([]);
	let pendingUploads = $state<UploadDto[]>([]);
	let input = $state('');
	let streamingContent = $state('');
	let streamingAttachments = $state<AttachmentDto[]>([]);
	let loading = $state(false);
	let error = $state('');
	let pollingGenerationId = $state<string | null>(null);
	let models = $state<ModelOption[]>([]);
	let modelsLoading = $state(false);
	let modelsRefreshing = $state(false);
	let sidebarCollapsed = $state(false);
	let settingsOpen = $state(false);
	let theme = $state<'dark' | 'light'>('dark');
	let chatAbortController = $state<AbortController | null>(null);

	let videoParams = $state<VideoGenerationParams>({
		aspectRatio: '16:9',
		duration: 8,
		resolution: '720p'
	});

	const activeModel = $derived(activeConversation?.model ?? DEFAULT_MODEL);

	const selectedModel = $derived(
		models.find((model) => model.id === activeModel) ?? null
	);

	const activeRoute = $derived(resolveRouteForModel(selectedModel));
	const isStreaming = $derived(loading && activeRoute === 'chat');
	const canAttach = $derived(supportsAttachments(selectedModel));

	const modelOptions = $derived.by(() => {
		if (activeConversation && !models.some((model) => model.id === activeConversation?.model)) {
			return [
				{
					id: activeConversation.model,
					label: activeConversation.model,
					inputModalities: [],
					outputModalities: []
				},
				...models
			];
		}
		return models;
	});

	const placeholder = $derived(placeholderForRoute(activeRoute));

	function applyTheme(next: 'dark' | 'light') {
		theme = next;
		document.documentElement.dataset.theme = next;
		localStorage.setItem('chat-gk-theme', next);
	}

	onMount(async () => {
		sidebarCollapsed = localStorage.getItem('chat-gk-sidebar-collapsed') === '1';
		const storedTheme = localStorage.getItem('chat-gk-theme');
		if (storedTheme === 'light' || storedTheme === 'dark') {
			applyTheme(storedTheme);
		}
		await loadModels();
		conversations = await fetchConversations();
		if (conversations[0]) {
			await selectConversation(conversations[0].id);
		}
	});

	function toggleSidebar() {
		sidebarCollapsed = !sidebarCollapsed;
		localStorage.setItem('chat-gk-sidebar-collapsed', sidebarCollapsed ? '1' : '0');
	}

	async function loadModels(refresh = false) {
		if (!refresh && (models.length > 0 || modelsLoading)) return;

		modelsLoading = true;
		try {
			models = await fetchModels(refresh);
		} catch {
			models = [
				{
					id: DEFAULT_MODEL,
					label: DEFAULT_MODEL,
					inputModalities: ['text', 'image', 'video', 'file'],
					outputModalities: ['text']
				}
			];
		} finally {
			modelsLoading = false;
		}
	}

	async function refreshModels() {
		if (modelsRefreshing || modelsLoading) return;

		modelsRefreshing = true;
		try {
			await loadModels(true);
		} finally {
			modelsRefreshing = false;
		}
	}

	async function resumePendingVideoPolls(detail: ConversationDetailDto) {
		for (const pending of detail.pendingGenerations) {
			if (
				pending.generation?.type === 'video' &&
				(pending.generation.status === 'pending' || pending.generation.status === 'running')
			) {
				void pollVideo(pending.generation.id);
			}
		}
	}

	async function selectConversation(id: string) {
		error = '';
		activeConversation = await fetchConversation(id);
		messages = [...activeConversation.messages, ...activeConversation.pendingGenerations];
		pendingUploads = [];
		input = '';
		streamingContent = '';
		streamingAttachments = [];
		await resumePendingVideoPolls(activeConversation);
	}

	async function handleCreate() {
		await loadModels();
		const model = models[0]?.id ?? DEFAULT_MODEL;
		const created = await createConversation(model);
		conversations = [created, ...conversations];
		await selectConversation(created.id);
	}

	async function handleDelete(id: string) {
		if (!window.confirm('Supprimer cette conversation ?')) return;

		await deleteConversation(id);
		conversations = conversations.filter((conversation) => conversation.id !== id);

		if (activeConversation?.id === id) {
			activeConversation = null;
			messages = [];
			if (conversations[0]) {
				await selectConversation(conversations[0].id);
			}
		}
	}

	async function handleRename(id: string, title: string) {
		const updated = await updateConversation(id, { title });
		conversations = conversations.map((conversation) =>
			conversation.id === id
				? { ...conversation, title: updated.title, updatedAt: updated.updatedAt }
				: conversation
		);
		if (activeConversation?.id === id) {
			activeConversation = { ...activeConversation, title: updated.title, updatedAt: updated.updatedAt };
		}
	}

	async function handleModelSelect(modelId: string) {
		if (!activeConversation || modelId === activeConversation.model) return;
		activeConversation = await updateConversation(activeConversation.id, { model: modelId });
		conversations = conversations.map((conversation) =>
			conversation.id === activeConversation?.id
				? { ...conversation, model: modelId, updatedAt: activeConversation.updatedAt }
				: conversation
		);
	}

	async function handleSettingsSave(updates: {
		systemPrompt: string;
		temperature: number | null;
		maxTokens: number | null;
	}) {
		if (!activeConversation) return;
		activeConversation = await updateConversation(activeConversation.id, updates);
	}

	function addUpload(upload: UploadDto) {
		pendingUploads = [...pendingUploads, upload];
	}

	function removeUpload(id: string) {
		pendingUploads = pendingUploads.filter((upload) => upload.id !== id);
	}

	async function refreshActiveConversation() {
		if (!activeConversation) return;
		activeConversation = await fetchConversation(activeConversation.id);
		messages = [...activeConversation.messages, ...activeConversation.pendingGenerations];
		conversations = await fetchConversations();
		await resumePendingVideoPolls(activeConversation);
	}

	async function pollVideo(generationId: string) {
		if (pollingGenerationId === generationId) return;
		pollingGenerationId = generationId;

		const poll = async () => {
			const result = await pollVideoGeneration(generationId);

			if (result.status === 'completed' || result.status === 'failed') {
				if (pollingGenerationId === generationId) pollingGenerationId = null;
				await refreshActiveConversation();
				return;
			}

			setTimeout(poll, 3000);
		};

		await poll();
	}

	function stopStreaming() {
		chatAbortController?.abort();
	}

	async function runStream(
		start: (callbacks: {
			onToken?: (token: string) => void;
			onAttachment?: (attachment: AttachmentDto) => void;
			signal?: AbortSignal;
		}) => Promise<unknown>
	) {
		const controller = new AbortController();
		chatAbortController = controller;
		loading = true;
		error = '';
		streamingContent = '';
		streamingAttachments = [];

		try {
			await start({
				signal: controller.signal,
				onToken: (token) => {
					streamingContent += token;
				},
				onAttachment: (attachment) => {
					streamingAttachments = [...streamingAttachments, attachment];
				}
			});
			await refreshActiveConversation();
		} catch (err) {
			if (controller.signal.aborted) {
				await refreshActiveConversation();
				return;
			}
			error = err instanceof Error ? err.message : 'Une erreur est survenue';
		} finally {
			loading = false;
			streamingContent = '';
			streamingAttachments = [];
			chatAbortController = null;
		}
	}

	async function handleSubmit(event: Event) {
		event.preventDefault();
		if (!activeConversation || !input.trim() || loading) return;

		const prompt = input.trim();
		const conversationId = activeConversation.id;
		const attachmentIds = pendingUploads.map((upload) => upload.id);
		const model = activeModel;

		input = '';
		pendingUploads = [];

		const optimisticUser: MessageDto = {
			id: crypto.randomUUID(),
			role: 'user',
			content: prompt,
			createdAt: new Date().toISOString(),
			attachments: []
		};
		messages = [...messages, optimisticUser];

		try {
			if (activeRoute === 'chat') {
				await runStream((callbacks) =>
					streamChat(conversationId, prompt, attachmentIds, callbacks)
				);
			} else if (activeRoute === 'image') {
				loading = true;
				await generateImage(conversationId, prompt, model, attachmentIds);
				await refreshActiveConversation();
				loading = false;
			} else {
				loading = true;
				const result = await startVideoGeneration(conversationId, prompt, model, {
					...videoParams,
					attachmentIds
				});
				await pollVideo(result.generationId);
				loading = false;
			}
		} catch (err) {
			error = err instanceof Error ? err.message : 'Une erreur est survenue';
			messages = messages.filter((message) => message.id !== optimisticUser.id);
			loading = false;
		}
	}

	async function handleRegenerate(messageId: string) {
		if (!activeConversation || loading) return;
		messages = messages.filter((message) => message.id !== messageId);
		await runStream((callbacks) => regenerateMessage(messageId, callbacks));
	}

	async function handleEdit(messageId: string, content: string) {
		if (!activeConversation || loading) return;
		const index = messages.findIndex((message) => message.id === messageId);
		if (index === -1) return;
		messages = messages.slice(0, index + 1).map((message) =>
			message.id === messageId ? { ...message, content } : message
		);
		await runStream((callbacks) => editMessage(messageId, content, callbacks));
	}

	async function handleDeleteMessage(messageId: string) {
		if (!window.confirm('Supprimer ce message et les réponses suivantes ?')) return;
		await deleteMessage(messageId);
		await refreshActiveConversation();
	}

	function handleExport() {
		if (!activeConversation) return;
		const markdown = conversationToMarkdown(activeConversation);
		downloadMarkdown(`${activeConversation.title || 'conversation'}.md`, markdown);
	}
</script>

<div class="app" class:sidebar-collapsed={sidebarCollapsed}>
	<ConversationSidebar
		{conversations}
		activeId={activeConversation?.id ?? null}
		collapsed={sidebarCollapsed}
		onToggle={toggleSidebar}
		onSelect={selectConversation}
		onCreate={handleCreate}
		onDelete={handleDelete}
		onrename={handleRename}
	/>

	<main class="chat">
		{#if activeConversation}
			<header class="toolbar">
				<div class="session">
					<h2>{activeConversation.title}</h2>
					<div class="header-actions">
						<button type="button" class="btn-text" onclick={handleExport}>Exporter</button>
						<button type="button" class="btn-text" onclick={() => (settingsOpen = true)}>
							Réglages
						</button>
					</div>
				</div>
				<ModelSelector
					models={modelOptions}
					value={activeModel}
					loading={modelsLoading}
					refreshing={modelsRefreshing}
					onselect={handleModelSelect}
					onrefresh={refreshModels}
				/>
			</header>

			<div class="thread">
				<MessageList
					{messages}
					streaming={isStreaming}
					{streamingContent}
					{streamingAttachments}
					actionsDisabled={loading}
					onregenerate={handleRegenerate}
					onedit={handleEdit}
					ondelete={handleDeleteMessage}
				/>
			</div>

			<footer class="footer">
				{#if error}
					<p class="body-sm">{error}</p>
				{/if}
				{#if pollingGenerationId}
					<p class="status eyebrow accent-label">
						<span class="indicator" aria-hidden="true"></span>
						Génération vidéo en cours
					</p>
				{/if}

				{#if activeRoute === 'video'}
					<div class="video-params">
						<label>
							<span class="eyebrow">Format</span>
							<select bind:value={videoParams.aspectRatio} disabled={loading}>
								<option value="16:9">16:9</option>
								<option value="9:16">9:16</option>
								<option value="1:1">1:1</option>
							</select>
						</label>
						<label>
							<span class="eyebrow">Durée</span>
							<select bind:value={videoParams.duration} disabled={loading}>
								<option value={4}>4 s</option>
								<option value={8}>8 s</option>
								<option value={12}>12 s</option>
							</select>
						</label>
						<label>
							<span class="eyebrow">Résolution</span>
							<select bind:value={videoParams.resolution} disabled={loading}>
								<option value="480p">480p</option>
								<option value="720p">720p</option>
								<option value="1080p">1080p</option>
							</select>
						</label>
					</div>
				{/if}

				<form onsubmit={handleSubmit}>
					<AttachmentComposer
						{pendingUploads}
						onUpload={addUpload}
						onRemove={removeUpload}
						disabled={loading || !canAttach}
					>
						<textarea
							bind:value={input}
							rows="1"
							placeholder={placeholder}
							disabled={loading && !isStreaming}
							onkeydown={(event) => {
								if (event.key === 'Enter' && !event.shiftKey) {
									event.preventDefault();
									event.currentTarget.form?.requestSubmit();
								}
							}}
						></textarea>
						{#if isStreaming}
							<button
								type="button"
								class="btn-ghost send stop"
								onclick={stopStreaming}
								aria-label="Arrêter la génération"
							>
								Arrêter
							</button>
						{:else}
							<button
								type="submit"
								class="btn-icon btn-icon-accent send"
								disabled={loading || !input.trim()}
								aria-label={loading ? 'Envoi en cours' : 'Envoyer'}
							>
								{#if loading}
									<Spinner size="sm" label="Envoi en cours…" />
								{:else}
									<svg viewBox="0 0 16 16" aria-hidden="true">
										<path
											d="M8 12V4M8 4L4.5 7.5M8 4l3.5 3.5"
											stroke="currentColor"
											stroke-width="1.5"
											stroke-linecap="round"
											stroke-linejoin="round"
										/>
									</svg>
								{/if}
							</button>
						{/if}
					</AttachmentComposer>
				</form>
			</footer>

			<SettingsPanel
				conversation={activeConversation}
				{theme}
				open={settingsOpen}
				onclose={() => (settingsOpen = false)}
				onsave={handleSettingsSave}
				onthemechange={applyTheme}
			/>
		{:else}
			<div class="welcome">
				<p class="eyebrow">Bienvenue</p>
				<p class="body-sm">Créez une conversation pour commencer.</p>
			</div>
		{/if}
	</main>
</div>

<style>
	.app {
		--sidebar-width: minmax(260px, 300px);
		display: grid;
		grid-template-columns: var(--sidebar-width) 1fr;
		height: 100dvh;
		overflow: hidden;
		transition: grid-template-columns 180ms ease;
	}

	.app.sidebar-collapsed {
		--sidebar-width: 4.5rem;
	}

	.chat {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		height: 100%;
		min-height: 0;
		overflow: hidden;
	}

	.thread {
		min-height: 0;
		overflow: hidden;
	}

	.toolbar {
		flex-wrap: wrap;
		z-index: 2;
	}

	.header-actions {
		display: flex;
		gap: var(--spacing-8);
		flex-shrink: 0;
	}

	.session {
		display: flex;
		align-items: center;
		gap: var(--spacing-16);
		min-width: 0;
		flex: 1;
	}

	.session h2 {
		margin: 0;
		font-size: var(--text-body-sm);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-body-sm);
		letter-spacing: var(--tracking-body-sm);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		min-width: 0;
	}

	.footer {
		flex-shrink: 0;
		padding: var(--spacing-16) var(--layout-gutter);
		border-top: 1px solid var(--color-iron);
		background: var(--surface-canvas);
	}

	.video-params {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--spacing-8);
		margin-bottom: var(--spacing-8);
	}

	.video-params label {
		display: grid;
		gap: 4px;
	}

	.video-params select {
		padding: var(--spacing-8);
		border: 1px solid var(--color-slate-edge);
		border-radius: var(--radius-inputs);
		background: var(--surface-elevated);
		color: var(--color-bone);
	}

	form {
		margin: 0;
	}

	.stop {
		margin-bottom: 2px;
		padding: var(--spacing-8) var(--spacing-16);
		font-size: var(--text-body-sm);
	}

	.status {
		display: flex;
		align-items: center;
		gap: var(--spacing-8);
		margin: 0 0 var(--spacing-8);
	}

	.body-sm {
		margin: 0 0 var(--spacing-8);
	}

	.indicator {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--color-soft-indigo);
		flex-shrink: 0;
	}

	.welcome {
		margin: auto;
		max-width: 20rem;
		padding: var(--spacing-24);
	}

	.welcome .body-sm {
		margin: var(--spacing-8) 0 0;
	}

	@media (max-width: 800px) {
		.app,
		.app.sidebar-collapsed {
			--sidebar-width: 1fr;
			grid-template-columns: 1fr;
			grid-template-rows: auto minmax(0, 1fr);
		}

		.toolbar {
			flex-direction: column;
			align-items: stretch;
		}

		.footer {
			padding-left: var(--spacing-16);
			padding-right: var(--spacing-16);
		}

		.video-params {
			grid-template-columns: 1fr;
		}
	}
</style>

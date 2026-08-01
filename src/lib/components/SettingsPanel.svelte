<script lang="ts">
	import type { ConversationDetailDto } from '$lib/types';
	import { DEFAULT_TEMPERATURE } from '$lib/types';

	let {
		conversation,
		theme = 'dark',
		open = false,
		onclose,
		onsave,
		onthemechange
	}: {
		conversation: ConversationDetailDto;
		theme?: 'dark' | 'light';
		open?: boolean;
		onclose?: () => void;
		onsave?: (updates: {
			systemPrompt: string;
			temperature: number | null;
			maxTokens: number | null;
		}) => void | Promise<void>;
		onthemechange?: (theme: 'dark' | 'light') => void;
	} = $props();

	let dialog = $state<HTMLDialogElement | null>(null);
	let systemPrompt = $state('');
	let temperature = $state(String(DEFAULT_TEMPERATURE));
	let maxTokens = $state('');
	let saving = $state(false);

	$effect(() => {
		if (!open) {
			dialog?.close();
			return;
		}
		systemPrompt = conversation.systemPrompt ?? '';
		temperature =
			conversation.temperature != null
				? String(conversation.temperature)
				: String(DEFAULT_TEMPERATURE);
		maxTokens = conversation.maxTokens != null ? String(conversation.maxTokens) : '';
		dialog?.showModal();
	});

	async function handleSave() {
		saving = true;
		try {
			const tempValue = temperature.trim() ? Number(temperature) : null;
			const maxValue = maxTokens.trim() ? Number.parseInt(maxTokens, 10) : null;
			await onsave?.({
				systemPrompt: systemPrompt.trim(),
				temperature: Number.isFinite(tempValue) ? tempValue : null,
				maxTokens: Number.isInteger(maxValue) && maxValue! > 0 ? maxValue : null
			});
			onclose?.();
		} finally {
			saving = false;
		}
	}
</script>

<dialog class="settings-dialog" bind:this={dialog} onclose={onclose}>
	<form method="dialog" class="panel surface-card" onsubmit={(event) => event.preventDefault()}>
		<header class="header">
			<h2>Réglages</h2>
			<button type="button" class="btn-icon" aria-label="Fermer" onclick={onclose}>×</button>
		</header>

		<label class="field">
			<span class="eyebrow">Instructions système</span>
			<textarea bind:value={systemPrompt} rows="5" placeholder="Comportement de l'assistant pour cette conversation…"></textarea>
		</label>

		<div class="grid">
			<label class="field">
				<span class="eyebrow">Température</span>
				<input type="number" min="0" max="2" step="0.1" bind:value={temperature} />
			</label>

			<label class="field">
				<span class="eyebrow">Max tokens</span>
				<input type="number" min="1" step="1" bind:value={maxTokens} placeholder="Par défaut" />
			</label>
		</div>

		<div class="field">
			<span class="eyebrow">Thème</span>
			<div class="theme-row">
				<button
					type="button"
					class="theme-btn"
					class:active={theme === 'dark'}
					onclick={() => onthemechange?.('dark')}
				>
					Sombre
				</button>
				<button
					type="button"
					class="theme-btn"
					class:active={theme === 'light'}
					onclick={() => onthemechange?.('light')}
				>
					Clair
				</button>
			</div>
		</div>

		<footer class="footer">
			<button type="button" class="btn-ghost" onclick={onclose}>Annuler</button>
			<button type="button" class="btn-primary" disabled={saving} onclick={handleSave}>
				{saving ? 'Enregistrement…' : 'Enregistrer'}
			</button>
		</footer>
	</form>
</dialog>

<style>
	.settings-dialog {
		border: none;
		padding: 0;
		background: transparent;
		max-width: min(92vw, 28rem);
	}

	.settings-dialog::backdrop {
		background: color-mix(in srgb, var(--color-pure-black) 65%, transparent);
	}

	.panel {
		display: grid;
		gap: var(--spacing-16);
		padding: var(--spacing-16);
		border-radius: var(--radius-cards);
		border: 1px solid var(--color-iron);
		background: var(--surface-card);
	}

	.header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--spacing-8);
	}

	.header h2 {
		margin: 0;
		font-size: var(--text-body);
		color: var(--color-bone);
	}

	.field {
		display: grid;
		gap: var(--spacing-8);
	}

	.field textarea,
	.field input {
		width: 100%;
		padding: var(--spacing-8) var(--spacing-16);
		border: 1px solid var(--color-slate-edge);
		border-radius: var(--radius-inputs);
		background: var(--surface-elevated);
		color: var(--color-bone);
	}

	.field textarea::placeholder,
	.field input::placeholder {
		color: var(--color-ash);
		opacity: 1;
	}

	.field textarea:focus,
	.field input:focus {
		outline: none;
		border-color: var(--color-soft-indigo);
	}

	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--spacing-16);
	}

	.theme-row {
		display: flex;
		gap: var(--spacing-8);
	}

	.theme-btn {
		flex: 1;
		padding: var(--spacing-8);
		border: 1px solid var(--color-iron);
		border-radius: var(--radius-inputs);
		background: transparent;
		color: var(--color-ash);
	}

	.theme-btn:hover:not(.active) {
		color: var(--color-bone);
		border-color: var(--color-slate-edge);
	}

	.theme-btn.active {
		border-color: var(--color-slate-edge);
		color: var(--color-bone);
		background: var(--surface-elevated);
	}

	.footer {
		display: flex;
		justify-content: flex-end;
		gap: var(--spacing-8);
	}
</style>

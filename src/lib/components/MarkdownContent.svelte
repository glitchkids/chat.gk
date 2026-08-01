<script lang="ts">
	import { browser } from '$app/environment';
	import { onMount } from 'svelte';
	import { renderMarkdown as renderMarkdownSsr } from '$lib/markdown-ssr';

	let {
		content,
		streaming = false
	}: {
		content: string;
		streaming?: boolean;
	} = $props();

	let root = $state<HTMLElement | null>(null);
	let html = $state('');

	$effect(() => {
		if (browser) {
			let cancelled = false;

			void import('$lib/markdown').then((mod) => {
				if (!cancelled) {
					html = mod.renderMarkdown(content);
				}
			});

			return () => {
				cancelled = true;
			};
		}

		html = renderMarkdownSsr(content);
	});

	onMount(() => {
		if (!root) return;

		const handleClick = async (event: MouseEvent) => {
			const target = event.target as HTMLElement | null;
			const button = target?.closest<HTMLButtonElement>('[data-copy-code]');
			if (!button || !root?.contains(button)) return;

			const block = button.closest('.code-block');
			const code = block?.querySelector('code');
			if (!code) return;

			try {
				await navigator.clipboard.writeText(code.textContent ?? '');
				const original = button.textContent;
				button.textContent = 'Copié';
				setTimeout(() => {
					button.textContent = original;
				}, 2000);
			} catch {
				// ignore clipboard errors
			}
		};

		root.addEventListener('click', handleClick);
		return () => root?.removeEventListener('click', handleClick);
	});
</script>

{#if content}
	<div class="markdown" class:streaming bind:this={root}>
		{@html html}
		{#if streaming}
			<span class="cursor" aria-hidden="true"></span>
		{/if}
	</div>
{/if}

<style>
	.markdown {
		color: var(--color-bone);
	}

	.markdown :global(> :first-child) {
		margin-top: 0;
	}

	.markdown :global(> :last-child) {
		margin-bottom: 0;
	}

	.markdown.streaming :global(> :last-child) {
		display: inline;
	}

	.markdown :global(.code-block) {
		position: relative;
	}

	.markdown :global(.code-copy) {
		position: absolute;
		top: var(--spacing-8);
		right: var(--spacing-8);
		z-index: 1;
		padding: 2px 8px;
		font-size: var(--text-caption);
		background: var(--surface-elevated);
		border: 1px solid var(--color-iron);
		border-radius: var(--radius-tags);
	}

	.cursor {
		display: inline-block;
		width: 2px;
		height: 1em;
		margin-left: 1px;
		vertical-align: text-bottom;
		background: var(--color-soft-indigo);
		animation: blink 1s step-end infinite;
	}

	@keyframes blink {
		50% {
			opacity: 0;
		}
	}
</style>

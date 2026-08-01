<script lang="ts">
	let {
		size = 'md',
		label = 'Chargement…'
	}: {
		size?: 'sm' | 'md';
		label?: string;
	} = $props();
</script>

<div class="spinner" class:sm={size === 'sm'} class:md={size === 'md'} role="status">
	<span class="sr-only">{label}</span>
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<circle class="track" cx="12" cy="12" r="9" />
		<circle class="arc" cx="12" cy="12" r="9" />
	</svg>
</div>

<style>
	.spinner {
		display: inline-flex;
		flex-shrink: 0;
	}

	.spinner.md {
		width: 1.25rem;
		height: 1.25rem;
	}

	.spinner.sm {
		width: 0.875rem;
		height: 0.875rem;
	}

	svg {
		width: 100%;
		height: 100%;
		animation: spin 0.9s linear infinite;
	}

	.track {
		fill: none;
		stroke: color-mix(in srgb, var(--color-soft-indigo) 18%, transparent);
		stroke-width: 2;
	}

	.arc {
		fill: none;
		stroke: var(--color-soft-indigo);
		stroke-width: 2;
		stroke-linecap: round;
		stroke-dasharray: 14 42;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>

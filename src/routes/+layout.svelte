<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import ImageLightbox from '$lib/components/ImageLightbox.svelte';
	import 'highlight.js/styles/github-dark.css';
	import '../app.css';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>chat.gk</title>
	{@html `<script>try{var t=localStorage.getItem('chat-gk-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}</script>`}
</svelte:head>

{@render children()}

<ImageLightbox />

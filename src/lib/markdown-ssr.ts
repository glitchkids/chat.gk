import { parseMarkdown } from '$lib/markdown-core';

export function renderMarkdown(content: string): string {
	return parseMarkdown(content);
}

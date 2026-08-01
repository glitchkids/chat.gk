import DOMPurify from 'isomorphic-dompurify';
import { parseMarkdown } from '$lib/markdown-core';

export function renderMarkdown(content: string): string {
	const raw = parseMarkdown(content);
	if (!raw) return '';

	return DOMPurify.sanitize(raw, {
		USE_PROFILES: { html: true },
		ADD_ATTR: ['target', 'rel', 'data-copy-code', 'class'],
		ADD_TAGS: ['button'],
		ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$))/i
	});
}

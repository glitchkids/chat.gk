import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import python from 'highlight.js/lib/languages/python';
import bash from 'highlight.js/lib/languages/bash';
import json from 'highlight.js/lib/languages/json';
import css from 'highlight.js/lib/languages/css';
import xml from 'highlight.js/lib/languages/xml';
import sql from 'highlight.js/lib/languages/sql';
import markdown from 'highlight.js/lib/languages/markdown';
import { marked } from 'marked';

hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('js', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('python', python);
hljs.registerLanguage('py', python);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('sh', bash);
hljs.registerLanguage('shell', bash);
hljs.registerLanguage('json', json);
hljs.registerLanguage('css', css);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('markdown', markdown);
hljs.registerLanguage('md', markdown);

function highlightCode(code: string, language?: string) {
	if (language && hljs.getLanguage(language)) {
		return hljs.highlight(code, { language }).value;
	}

	const auto = hljs.highlightAuto(code);
	return auto.value;
}

function escapeHtmlAttr(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;');
}

function sanitizeLinkHref(href: string | null | undefined): string | null {
	if (!href?.trim()) return null;

	const trimmed = href.trim();
	if (trimmed.startsWith('#')) return trimmed;
	if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;

	try {
		const url = new URL(trimmed);
		if (url.protocol === 'http:' || url.protocol === 'https:') {
			return url.href;
		}
	} catch {
		if (!/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !trimmed.includes(':')) {
			return trimmed;
		}
	}

	return null;
}

marked.use({
	renderer: {
		link({ href, title, text }) {
			const safeHref = sanitizeLinkHref(href);
			if (!safeHref) return text;

			const titleAttr = title ? ` title="${escapeHtmlAttr(title)}"` : '';
			return `<a href="${escapeHtmlAttr(safeHref)}"${titleAttr} target="_blank" rel="noreferrer noopener">${text}</a>`;
		},
		code({ text, lang }) {
			const language = lang || '';
			const highlighted = highlightCode(text, language);
			const langClass = language ? ` language-${language}` : '';
			return `<div class="code-block"><button type="button" class="code-copy btn-text" data-copy-code>Copier</button><pre><code class="hljs${langClass}">${highlighted}</code></pre></div>`;
		}
	}
});

marked.setOptions({
	gfm: true,
	breaks: true
});

export function parseMarkdown(content: string): string {
	if (!content.trim()) return '';
	return marked.parse(content, { async: false }) as string;
}

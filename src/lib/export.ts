import type { ConversationDetailDto } from '$lib/types';

export function conversationToMarkdown(conversation: ConversationDetailDto): string {
	const lines: string[] = [`# ${conversation.title}`, ''];

	for (const message of conversation.messages) {
		const label = message.role === 'user' ? 'User' : message.role === 'assistant' ? 'Assistant' : 'System';
		lines.push(`## ${label}`, '', message.content || '_vide_', '');

		for (const attachment of message.attachments) {
			lines.push(`- [${attachment.filename}](${attachment.url})`);
		}

		if (message.generation?.resultUrl) {
			lines.push(`- [Génération ${message.generation.type}](${message.generation.resultUrl})`);
		}

		if (message.attachments.length > 0 || message.generation?.resultUrl) {
			lines.push('');
		}
	}

	return lines.join('\n').trim() + '\n';
}

export function downloadMarkdown(filename: string, content: string) {
	const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
	const objectUrl = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = objectUrl;
	anchor.download = filename;
	anchor.rel = 'noopener';
	document.body.appendChild(anchor);
	anchor.click();
	anchor.remove();
	URL.revokeObjectURL(objectUrl);
}

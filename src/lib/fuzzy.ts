export function fuzzyScore(query: string, text: string): number {
	const normalizedQuery = query.trim().toLowerCase();
	if (!normalizedQuery) return 1;

	const normalizedText = text.toLowerCase();
	if (normalizedText.includes(normalizedQuery)) {
		return 1000 - normalizedText.indexOf(normalizedQuery);
	}

	let score = 0;
	let queryIndex = 0;
	let lastMatch = -1;

	for (let textIndex = 0; textIndex < normalizedText.length && queryIndex < normalizedQuery.length; textIndex++) {
		if (normalizedText[textIndex] !== normalizedQuery[queryIndex]) continue;

		score += 1;
		if (lastMatch === textIndex - 1) score += 2;
		if (textIndex === 0 || /[\s/.:_-]/.test(normalizedText[textIndex - 1] ?? '')) score += 3;
		lastMatch = textIndex;
		queryIndex += 1;
	}

	return queryIndex === normalizedQuery.length ? score : -1;
}

export function fuzzyFilter<T>(
	items: T[],
	query: string,
	getText: (item: T) => string,
	limit = 60
): T[] {
	const trimmed = query.trim();
	if (!trimmed) return items;

	return items
		.map((item) => ({ item, score: fuzzyScore(trimmed, getText(item)) }))
		.filter((result) => result.score >= 0)
		.sort((left, right) => right.score - left.score)
		.slice(0, limit)
		.map((result) => result.item);
}

export function highlightParts(text: string, query: string): Array<{ text: string; match: boolean }> {
	const trimmed = query.trim().toLowerCase();
	if (!trimmed) return [{ text, match: false }];

	const parts: Array<{ text: string; match: boolean }> = [];
	let queryIndex = 0;
	let chunkStart = 0;

	for (let index = 0; index < text.length; index++) {
		if (text[index]?.toLowerCase() !== trimmed[queryIndex]) continue;

		if (index > chunkStart) {
			parts.push({ text: text.slice(chunkStart, index), match: false });
		}

		const matchStart = index;
		while (
			index < text.length &&
			queryIndex < trimmed.length &&
			text[index]?.toLowerCase() === trimmed[queryIndex]
		) {
			index += 1;
			queryIndex += 1;
		}

		parts.push({ text: text.slice(matchStart, index), match: true });
		chunkStart = index;
		index -= 1;
	}

	if (chunkStart < text.length) {
		parts.push({ text: text.slice(chunkStart), match: false });
	}

	return parts.length > 0 ? parts : [{ text, match: false }];
}

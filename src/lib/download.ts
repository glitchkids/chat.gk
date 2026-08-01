export async function downloadMediaFile(src: string, filename: string) {
	const response = await fetch(src);
	if (!response.ok) {
		throw new Error('Impossible de télécharger le fichier');
	}

	const blob = await response.blob();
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

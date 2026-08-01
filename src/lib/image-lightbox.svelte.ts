import { downloadMediaFile } from '$lib/download';

export type LightboxImage = {
	src: string;
	filename: string;
};

class ImageLightboxState {
	image = $state<LightboxImage | null>(null);

	open(src: string, filename: string) {
		this.image = { src, filename: filename || 'image' };
	}

	close() {
		this.image = null;
	}
}

export const imageLightbox = new ImageLightboxState();

export function openImageLightbox(src: string, filename: string) {
	imageLightbox.open(src, filename);
}

export function closeImageLightbox() {
	imageLightbox.close();
}

export async function downloadLightboxImage(image: LightboxImage) {
	await downloadMediaFile(image.src, image.filename);
}

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { dataDir, generatedDir, uploadDir } from '$lib/server/config';

export const MAX_IMAGE_SIZE = 20 * 1024 * 1024;
export const MAX_VIDEO_SIZE = 50 * 1024 * 1024;
export const MAX_FILE_SIZE = 20 * 1024 * 1024;

const EXTENSION_TO_MIME: Record<string, string> = {
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.webp': 'image/webp',
	'.gif': 'image/gif',
	'.mp4': 'video/mp4',
	'.webm': 'video/webm',
	'.pdf': 'application/pdf',
	'.mp3': 'audio/mpeg',
	'.wav': 'audio/wav',
	'.m4a': 'audio/mp4',
	'.ogg': 'audio/ogg'
};

const ALLOWED_UPLOAD_EXTENSIONS = new Set(Object.keys(EXTENSION_TO_MIME));
const ALLOWED_UPLOAD_MIME_TYPES = new Set(Object.values(EXTENSION_TO_MIME));

export function ensureStorageDirs() {
	mkdirSync(uploadDir, { recursive: true });
	mkdirSync(generatedDir, { recursive: true });
}

function resolveUnderRoot(root: string, relativePath: string): string | null {
	if (relativePath.includes('\0')) return null;

	const normalized = relativePath.replace(/\\/g, '/');
	if (normalized.includes('..') || isAbsolute(normalized)) return null;

	const resolved = resolve(root, normalized);
	const rel = relative(root, resolved);
	if (rel.startsWith('..') || isAbsolute(rel)) return null;

	return resolved;
}

export function resolveMediaPath(pathSegments: string[]): string | null {
	const joined = pathSegments.join('/').replace(/\\/g, '/');
	if (joined.includes('\0') || joined.includes('..')) return null;

	if (joined.startsWith('uploads/')) {
		return resolveUnderRoot(uploadDir, joined.slice('uploads/'.length));
	}

	if (joined.startsWith('generated/')) {
		return resolveUnderRoot(generatedDir, joined.slice('generated/'.length));
	}

	return null;
}

export function resolveStoragePath(storagePath: string): string | null {
	const normalized = storagePath.replace(/\\/g, '/');
	if (normalized.includes('\0') || normalized.includes('..')) return null;

	if (normalized.startsWith('data/uploads/')) {
		return resolveUnderRoot(uploadDir, normalized.slice('data/uploads/'.length));
	}

	if (normalized.startsWith('data/generated/')) {
		return resolveUnderRoot(generatedDir, normalized.slice('data/generated/'.length));
	}

	if (normalized.startsWith('uploads/')) {
		return resolveUnderRoot(uploadDir, normalized.slice('uploads/'.length));
	}

	if (normalized.startsWith('generated/')) {
		return resolveUnderRoot(generatedDir, normalized.slice('generated/'.length));
	}

	return null;
}

export function validateUploadFile(
	filename: string,
	declaredMime: string
): { kind: 'image' | 'video' | 'file' | 'audio'; mimeType: string; ext: string } {
	const ext = extname(filename).toLowerCase();
	if (!ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
		throw new Error('Type de fichier non autorisé.');
	}

	const expectedMime = EXTENSION_TO_MIME[ext];
	const mimeType =
		declaredMime && declaredMime !== 'application/octet-stream'
			? declaredMime
			: mimeFromFilename(filename);

	if (!ALLOWED_UPLOAD_MIME_TYPES.has(mimeType)) {
		throw new Error('Type MIME non autorisé.');
	}

	if (mimeType !== expectedMime) {
		throw new Error("Le type du fichier ne correspond pas à son extension.");
	}

	const kind = detectKind(mimeType);
	if (kind === 'file' && ext !== '.pdf') {
		throw new Error('Seuls les fichiers PDF sont acceptés comme documents.');
	}

	return { kind, mimeType, ext };
}

export function saveUpload(buffer: Buffer, ext: string): string {
	ensureStorageDirs();
	const id = randomUUID();
	const relativePath = join('uploads', `${id}${ext}`);
	writeFileSync(join(dataDir, relativePath), buffer);
	return relativePath.replace(/\\/g, '/');
}

export function saveGenerated(buffer: Buffer, ext: string): string {
	ensureStorageDirs();
	const id = randomUUID();
	const relativePath = join('generated', `${id}${ext}`);
	writeFileSync(join(dataDir, relativePath), buffer);
	return relativePath.replace(/\\/g, '/');
}

export function readStorageFile(storagePath: string): Buffer {
	const filePath = resolveStoragePath(storagePath);
	if (!filePath) {
		throw new Error('Chemin de stockage invalide');
	}

	return readFileSync(filePath);
}

export function toDataUrl(buffer: Buffer, mimeType: string): string {
	return `data:${mimeType};base64,${buffer.toString('base64')}`;
}

export function mediaUrlFromPath(storagePath: string): string {
	const normalized = storagePath.replace(/\\/g, '/');
	if (!resolveStoragePath(normalized)) return '';

	if (normalized.startsWith('data/uploads/')) {
		return `/api/media/${normalized.replace('data/uploads/', 'uploads/')}`;
	}

	if (normalized.startsWith('data/generated/')) {
		return `/api/media/${normalized.replace('data/generated/', 'generated/')}`;
	}

	if (normalized.startsWith('uploads/') || normalized.startsWith('generated/')) {
		return `/api/media/${normalized}`;
	}

	return '';
}

export function guessExtension(mimeType: string): string {
	const map: Record<string, string> = {
		'image/png': '.png',
		'image/jpeg': '.jpg',
		'image/webp': '.webp',
		'image/gif': '.gif',
		'video/mp4': '.mp4',
		'video/webm': '.webm',
		'application/pdf': '.pdf',
		'audio/mpeg': '.mp3',
		'audio/wav': '.wav'
	};
	return map[mimeType] ?? '';
}

export function mimeFromFilename(filename: string): string {
	const ext = extname(filename).toLowerCase();
	return EXTENSION_TO_MIME[ext] ?? 'application/octet-stream';
}

export function detectKind(mimeType: string): 'image' | 'video' | 'file' | 'audio' {
	if (mimeType.startsWith('image/')) return 'image';
	if (mimeType.startsWith('video/')) return 'video';
	if (mimeType.startsWith('audio/')) return 'audio';
	return 'file';
}

export function validateUploadSize(kind: 'image' | 'video' | 'file' | 'audio', size: number) {
	if (kind === 'video' && size > MAX_VIDEO_SIZE) {
		throw new Error('La vidéo dépasse la limite de 50 Mo.');
	}
	if (kind === 'image' && size > MAX_IMAGE_SIZE) {
		throw new Error("L'image dépasse la limite de 20 Mo.");
	}
	if ((kind === 'file' || kind === 'audio') && size > MAX_FILE_SIZE) {
		throw new Error('Le fichier dépasse la limite de 20 Mo.');
	}
}

export function ensureParentDir(filePath: string) {
	mkdirSync(dirname(filePath), { recursive: true });
}

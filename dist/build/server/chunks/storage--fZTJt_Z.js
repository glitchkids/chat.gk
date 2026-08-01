import { b as dataDir, u as uploadDir, c as generatedDir } from './config-CGN0_rSQ.js';
import { randomUUID } from 'node:crypto';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join, extname, isAbsolute, resolve, relative } from 'node:path';

var EXTENSION_TO_MIME = {
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".webp": "image/webp",
	".gif": "image/gif",
	".mp4": "video/mp4",
	".webm": "video/webm",
	".pdf": "application/pdf",
	".mp3": "audio/mpeg",
	".wav": "audio/wav",
	".m4a": "audio/mp4",
	".ogg": "audio/ogg"
};
var ALLOWED_UPLOAD_EXTENSIONS = new Set(Object.keys(EXTENSION_TO_MIME));
var ALLOWED_UPLOAD_MIME_TYPES = new Set(Object.values(EXTENSION_TO_MIME));
function ensureStorageDirs() {
	mkdirSync(uploadDir, { recursive: true });
	mkdirSync(generatedDir, { recursive: true });
}
function resolveUnderRoot(root, relativePath) {
	if (relativePath.includes("\0")) return null;
	const normalized = relativePath.replace(/\\/g, "/");
	if (normalized.includes("..") || isAbsolute(normalized)) return null;
	const resolved = resolve(root, normalized);
	const rel = relative(root, resolved);
	if (rel.startsWith("..") || isAbsolute(rel)) return null;
	return resolved;
}
function resolveMediaPath(pathSegments) {
	const joined = pathSegments.join("/").replace(/\\/g, "/");
	if (joined.includes("\0") || joined.includes("..")) return null;
	if (joined.startsWith("uploads/")) return resolveUnderRoot(uploadDir, joined.slice(8));
	if (joined.startsWith("generated/")) return resolveUnderRoot(generatedDir, joined.slice(10));
	return null;
}
function resolveStoragePath(storagePath) {
	const normalized = storagePath.replace(/\\/g, "/");
	if (normalized.includes("\0") || normalized.includes("..")) return null;
	if (normalized.startsWith("data/uploads/")) return resolveUnderRoot(uploadDir, normalized.slice(13));
	if (normalized.startsWith("data/generated/")) return resolveUnderRoot(generatedDir, normalized.slice(15));
	if (normalized.startsWith("uploads/")) return resolveUnderRoot(uploadDir, normalized.slice(8));
	if (normalized.startsWith("generated/")) return resolveUnderRoot(generatedDir, normalized.slice(10));
	return null;
}
function validateUploadFile(filename, declaredMime) {
	const ext = extname(filename).toLowerCase();
	if (!ALLOWED_UPLOAD_EXTENSIONS.has(ext)) throw new Error("Type de fichier non autorisé.");
	const expectedMime = EXTENSION_TO_MIME[ext];
	const mimeType = declaredMime && declaredMime !== "application/octet-stream" ? declaredMime : mimeFromFilename(filename);
	if (!ALLOWED_UPLOAD_MIME_TYPES.has(mimeType)) throw new Error("Type MIME non autorisé.");
	if (mimeType !== expectedMime) throw new Error("Le type du fichier ne correspond pas à son extension.");
	const kind = detectKind(mimeType);
	if (kind === "file" && ext !== ".pdf") throw new Error("Seuls les fichiers PDF sont acceptés comme documents.");
	return {
		kind,
		mimeType,
		ext
	};
}
function saveUpload(buffer, ext) {
	ensureStorageDirs();
	const id = randomUUID();
	const relativePath = join("uploads", `${id}${ext}`);
	writeFileSync(join(dataDir, relativePath), buffer);
	return relativePath.replace(/\\/g, "/");
}
function saveGenerated(buffer, ext) {
	ensureStorageDirs();
	const id = randomUUID();
	const relativePath = join("generated", `${id}${ext}`);
	writeFileSync(join(dataDir, relativePath), buffer);
	return relativePath.replace(/\\/g, "/");
}
function readStorageFile(storagePath) {
	const filePath = resolveStoragePath(storagePath);
	if (!filePath) throw new Error("Chemin de stockage invalide");
	return readFileSync(filePath);
}
function toDataUrl(buffer, mimeType) {
	return `data:${mimeType};base64,${buffer.toString("base64")}`;
}
function mediaUrlFromPath(storagePath) {
	const normalized = storagePath.replace(/\\/g, "/");
	if (!resolveStoragePath(normalized)) return "";
	if (normalized.startsWith("data/uploads/")) return `/api/media/${normalized.replace("data/uploads/", "uploads/")}`;
	if (normalized.startsWith("data/generated/")) return `/api/media/${normalized.replace("data/generated/", "generated/")}`;
	if (normalized.startsWith("uploads/") || normalized.startsWith("generated/")) return `/api/media/${normalized}`;
	return "";
}
function guessExtension(mimeType) {
	return {
		"image/png": ".png",
		"image/jpeg": ".jpg",
		"image/webp": ".webp",
		"image/gif": ".gif",
		"video/mp4": ".mp4",
		"video/webm": ".webm",
		"application/pdf": ".pdf",
		"audio/mpeg": ".mp3",
		"audio/wav": ".wav"
	}[mimeType] ?? "";
}
function mimeFromFilename(filename) {
	return EXTENSION_TO_MIME[extname(filename).toLowerCase()] ?? "application/octet-stream";
}
function detectKind(mimeType) {
	if (mimeType.startsWith("image/")) return "image";
	if (mimeType.startsWith("video/")) return "video";
	if (mimeType.startsWith("audio/")) return "audio";
	return "file";
}
function validateUploadSize(kind, size) {
	if (kind === "video" && size > 52428800) throw new Error("La vidéo dépasse la limite de 50 Mo.");
	if (kind === "image" && size > 20971520) throw new Error("L'image dépasse la limite de 20 Mo.");
	if ((kind === "file" || kind === "audio") && size > 20971520) throw new Error("Le fichier dépasse la limite de 20 Mo.");
}

export { mimeFromFilename as a, validateUploadSize as b, saveUpload as c, detectKind as d, readStorageFile as e, ensureStorageDirs as f, guessExtension as g, mediaUrlFromPath as m, resolveMediaPath as r, saveGenerated as s, toDataUrl as t, validateUploadFile as v };
//# sourceMappingURL=storage--fZTJt_Z.js.map

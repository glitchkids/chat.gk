import { env } from '$env/dynamic/private';
import { join } from 'node:path';

function resolveDataDir(): string {
	if (env.CHAT_GK_DATA) {
		return env.CHAT_GK_DATA;
	}
	return join(process.cwd(), 'data');
}

function resolveDbPath(): string {
	const raw = env.DATABASE_URL ?? join(resolveDataDir(), 'app.db');
	return raw.replace(/^file:/, '');
}

function resolveMigrationsFolder(): string {
	return env.DRIZZLE_MIGRATIONS_FOLDER ?? join(process.cwd(), 'drizzle');
}

export const dataDir = resolveDataDir();
export const dbPath = resolveDbPath();
export const uploadDir = join(dataDir, 'uploads');
export const generatedDir = join(dataDir, 'generated');
export const migrationsFolder = resolveMigrationsFolder();

export function getHost(): string {
	return env.HOST ?? '127.0.0.1';
}

export function getPort(): number {
	const port = Number(env.PORT ?? 5173);
	return Number.isFinite(port) ? port : 5173;
}

export function getAppOrigin(): string {
	const origin = env.ORIGIN;
	if (origin) return origin.replace(/\/$/, '');
	return `http://${getHost()}:${getPort()}`;
}

export function getOpenRouterApiKey(): string {
	const key = env.OPENROUTER_API_KEY?.trim();
	if (!key) {
		throw new Error(
			'OPENROUTER_API_KEY est requise. Définissez-la dans .env, ~/.chat.gk/.env, ou via export OPENROUTER_API_KEY=...'
		);
	}
	return key;
}

let configValidated = false;
let startupLogged = false;

export function assertConfig(): void {
	if (configValidated) return;
	getOpenRouterApiKey();
	configValidated = true;
}

export function logStartupPaths(): void {
	if (startupLogged) return;
	startupLogged = true;

	const envFile = join(dataDir, '.env');

	console.log('chat.gk — initialisation');
	console.log(`  origine       : ${getAppOrigin()}`);
	console.log(`  données       : ${dataDir}`);
	console.log(`  base SQLite   : ${dbPath}`);
	console.log(`  uploads       : ${uploadDir}`);
	console.log(`  générés       : ${generatedDir}`);
	console.log(`  migrations    : ${migrationsFolder}`);
	console.log(`  configuration : ${envFile}`);
	console.log(`  répertoire    : ${process.cwd()}`);
}

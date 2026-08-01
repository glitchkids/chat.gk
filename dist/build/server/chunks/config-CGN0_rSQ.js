import { p as private_env } from './index.js-ke3cHJav.js';
import { join } from 'node:path';

//#region src/lib/server/config.ts
function resolveDataDir() {
	if (private_env.CHAT_GK_DATA) return private_env.CHAT_GK_DATA;
	return join(process.cwd(), "data");
}
function resolveDbPath() {
	return (private_env.DATABASE_URL ?? join(resolveDataDir(), "app.db")).replace(/^file:/, "");
}
function resolveMigrationsFolder() {
	return private_env.DRIZZLE_MIGRATIONS_FOLDER ?? join(process.cwd(), "drizzle");
}
var dataDir = resolveDataDir();
var dbPath = resolveDbPath();
var uploadDir = join(dataDir, "uploads");
var generatedDir = join(dataDir, "generated");
var migrationsFolder = resolveMigrationsFolder();
function getHost() {
	return private_env.HOST ?? "127.0.0.1";
}
function getPort() {
	const port = Number(private_env.PORT ?? 5173);
	return Number.isFinite(port) ? port : 5173;
}
function getAppOrigin() {
	const origin = private_env.ORIGIN;
	if (origin) return origin.replace(/\/$/, "");
	return `http://${getHost()}:${getPort()}`;
}
function getOpenRouterApiKey() {
	const key = private_env.OPENROUTER_API_KEY?.trim();
	if (!key) throw new Error("OPENROUTER_API_KEY est requise. Définissez-la dans .env, ~/.chat.gk/.env, ou via export OPENROUTER_API_KEY=...");
	return key;
}
var configValidated = false;
var startupLogged = false;
function assertConfig() {
	if (configValidated) return;
	getOpenRouterApiKey();
	configValidated = true;
}
function logStartupPaths() {
	if (startupLogged) return;
	startupLogged = true;
	const envFile = join(dataDir, ".env");
	console.log("chat.gk — initialisation");
	console.log(`  origine       : ${getAppOrigin()}`);
	console.log(`  données       : ${dataDir}`);
	console.log(`  base SQLite   : ${dbPath}`);
	console.log(`  uploads       : ${uploadDir}`);
	console.log(`  générés       : ${generatedDir}`);
	console.log(`  migrations    : ${migrationsFolder}`);
	console.log(`  configuration : ${envFile}`);
	console.log(`  répertoire    : ${process.cwd()}`);
}

export { getOpenRouterApiKey as a, dataDir as b, generatedDir as c, dbPath as d, assertConfig as e, getAppOrigin as g, logStartupPaths as l, uploadDir as u };
//# sourceMappingURL=config-CGN0_rSQ.js.map

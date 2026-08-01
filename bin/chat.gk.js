#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { fileURLToPath } from 'node:url';
import { ensureDataLayout } from './init-data.mjs';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const defaultDataDir = process.env.CHAT_GK_DATA ?? join(homedir(), '.chat.gk');
const envFile = join(defaultDataDir, '.env');

const REQUIRED_VARS = [
	{
		key: 'OPENROUTER_API_KEY',
		label: 'Clé API OpenRouter',
		hint: 'sk-or-v1-...',
		validate: (value) =>
			value.startsWith('sk-or-') ? null : 'La clé doit commencer par sk-or-'
	}
];

function parseEnvFile(content) {
	const values = {};
	for (const line of content.split('\n')) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;
		const separator = trimmed.indexOf('=');
		if (separator === -1) continue;
		const key = trimmed.slice(0, separator).trim();
		const value = trimmed.slice(separator + 1).trim().replace(/^["']|["']$/g, '');
		if (key) values[key] = value;
	}
	return values;
}

function resolveEnvFile() {
	const dataDir = process.env.CHAT_GK_DATA ?? defaultDataDir;
	return join(dataDir, '.env');
}

function loadEnvFile() {
	const file = resolveEnvFile();
	if (!existsSync(file)) return {};

	const content = readFileSync(file, 'utf8');
	const values = parseEnvFile(content);

	for (const [key, value] of Object.entries(values)) {
		if (process.env[key] === undefined) {
			process.env[key] = value;
		}
	}

	return values;
}

function applyDefaults() {
	const dataDir = process.env.CHAT_GK_DATA ?? defaultDataDir;
	process.env.CHAT_GK_DATA ??= dataDir;
	process.env.DATABASE_URL ??= join(dataDir, 'app.db');
	process.env.DRIZZLE_MIGRATIONS_FOLDER ??= join(packageRoot, 'drizzle');
	process.env.HOST ??= '127.0.0.1';
	process.env.PORT ??= '5173';
}

function isMissing(value) {
	return !value?.trim();
}

async function promptForValue({ key, label, hint, validate }) {
	const rl = createInterface({ input, output });

	while (true) {
		const answer = (await rl.question(`${label}${hint ? ` (${hint})` : ''} : `)).trim();
		if (!answer) {
			output.write('Cette valeur est obligatoire.\n');
			continue;
		}

		const error = validate?.(answer);
		if (error) {
			output.write(`${error}\n`);
			continue;
		}

		rl.close();
		return answer;
	}
}

function serializeEnvValue(value) {
	if (/[\s#"'=]/.test(value)) {
		return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
	}
	return value;
}

function writeEnvFile(fileValues) {
	const dataDir = process.env.CHAT_GK_DATA ?? defaultDataDir;
	const file = join(dataDir, '.env');
	mkdirSync(dataDir, { recursive: true });
	const merged = {
		OPENROUTER_API_KEY: fileValues.OPENROUTER_API_KEY ?? '',
		DATABASE_URL: fileValues.DATABASE_URL ?? join(dataDir, 'app.db'),
		HOST: fileValues.HOST ?? '127.0.0.1',
		PORT: fileValues.PORT ?? '5173',
		CHAT_GK_DATA: fileValues.CHAT_GK_DATA ?? dataDir
	};

	const lines = [
		'# chat.gk — configuration locale',
		'# https://openrouter.ai/keys',
		'',
		`OPENROUTER_API_KEY=${serializeEnvValue(merged.OPENROUTER_API_KEY)}`,
		`DATABASE_URL=${serializeEnvValue(merged.DATABASE_URL)}`,
		`CHAT_GK_DATA=${serializeEnvValue(merged.CHAT_GK_DATA)}`,
		`HOST=${serializeEnvValue(merged.HOST)}`,
		`PORT=${serializeEnvValue(merged.PORT)}`
	];

	writeFileSync(file, `${lines.join('\n')}\n`, { mode: 0o600 });
}

async function ensureRequiredEnv(fileValues) {
	const missing = REQUIRED_VARS.filter(({ key }) => isMissing(process.env[key]));

	if (missing.length === 0) {
		return fileValues;
	}

	const envPath = resolveEnvFile();

	if (!input.isTTY) {
		console.error('Variables d’environnement obligatoires manquantes :');
		for (const { key } of missing) {
			console.error(`  - ${key}`);
		}
		console.error('');
		console.error(`Lancez la commande dans un terminal interactif, ou créez ${envPath}`);
		process.exit(1);
	}

	const isFirstRun = !existsSync(envPath);
	output.write(
		isFirstRun
			? '\nPremière configuration de chat.gk\n\n'
			: '\nConfiguration incomplète — complétez les valeurs manquantes\n\n'
	);

	const updated = { ...fileValues };

	for (const variable of missing) {
		const value = await promptForValue(variable);
		process.env[variable.key] = value;
		updated[variable.key] = value;
	}

	writeEnvFile(updated);
	output.write(`\nConfiguration enregistrée dans ${resolveEnvFile()}\n\n`);

	return updated;
}

function initializeAppData() {
	try {
		return ensureDataLayout({ packageRoot });
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		console.error(`Initialisation des données impossible : ${message}`);
		process.exit(1);
	}
}

function startServer() {
	const serverEntry = join(packageRoot, 'build', 'index.js');

	if (!existsSync(serverEntry)) {
		console.error('Build introuvable. Réinstallez le package :');
		console.error('  pnpm -g github:glitchkids/chat.gk');
		console.error('Ou compilez depuis les sources : pnpm build');
		process.exit(1);
	}

	const child = spawn(process.execPath, [serverEntry], {
		env: process.env,
		stdio: 'inherit',
		cwd: packageRoot
	});

	child.on('exit', (code, signal) => {
		if (signal) {
			process.kill(process.pid, signal);
			return;
		}
		process.exit(code ?? 0);
	});
}

const fileValues = loadEnvFile();
applyDefaults();

const layout = initializeAppData();

await ensureRequiredEnv(fileValues);
applyDefaults();

const envPath = resolveEnvFile();
output.write('chat.gk — chemins\n');
output.write(`  données       : ${layout.dataDir}\n`);
output.write(`  base SQLite   : ${layout.dbPath}\n`);
output.write(`  uploads       : ${join(layout.dataDir, 'uploads')}\n`);
output.write(`  générés       : ${join(layout.dataDir, 'generated')}\n`);
output.write(`  migrations    : ${layout.migrationsFolder}\n`);
output.write(`  configuration : ${envPath}\n`);
output.write(`  répertoire    : ${packageRoot}\n`);
if (layout.createdDatabase) {
	output.write('\nBase SQLite créée.\n');
}
output.write('\n');

startServer();

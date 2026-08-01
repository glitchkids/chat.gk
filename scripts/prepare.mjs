#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const serverEntry = join(root, 'build', 'index.js');
const localBin = join(root, 'node_modules', '.bin');

function run(command) {
	const env = {
		...process.env,
		PATH: `${localBin}${delimiter}${process.env.PATH ?? ''}`
	};

	execSync(command, { cwd: root, stdio: 'inherit', env, shell: true });
}

if (!existsSync(localBin)) {
	console.error('chat.gk: dépendances manquantes. Relancez l’installation.');
	process.exit(1);
}

run('svelte-kit sync');

if (process.env.CHAT_GK_SKIP_PREPARE_BUILD === '1') {
	process.exit(0);
}

if (existsSync(serverEntry)) {
	process.exit(0);
}

console.log('chat.gk: compilation du serveur (première installation)…');
run('vite build');
console.log('chat.gk: compilation terminée.');

#!/usr/bin/env node
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = join(root, 'dist');
const packDir = join(root, '.pack-tmp');

function cleanDir(path) {
	rmSync(path, { recursive: true, force: true });
	mkdirSync(path, { recursive: true });
}

function findTarball(directory) {
	const archive = readdirSync(directory).find((name) => name.endsWith('.tgz'));
	if (!archive) {
		throw new Error(`Aucune archive .tgz trouvée dans ${directory}`);
	}
	return join(directory, archive);
}

function flattenPackageDir(targetDir) {
	const packageDir = join(targetDir, 'package');
	if (!existsSync(packageDir)) return;

	for (const entry of readdirSync(packageDir)) {
		renameSync(join(packageDir, entry), join(targetDir, entry));
	}

	rmSync(packageDir, { recursive: true, force: true });
}

cleanDir(packDir);
cleanDir(distDir);

console.log('chat.gk: création de l’archive npm…');
execSync('pnpm pack --pack-destination .pack-tmp', { cwd: root, stdio: 'inherit' });

const tarball = findTarball(packDir);
console.log(`chat.gk: extraction de ${tarball} → dist/`);

execFileSync('tar', ['-xzf', tarball, '-C', distDir], { stdio: 'inherit' });
flattenPackageDir(distDir);

rmSync(packDir, { recursive: true, force: true });

console.log(`chat.gk: package prêt dans ${distDir}`);

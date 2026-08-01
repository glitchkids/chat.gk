#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const packagePath = join(root, 'package.json');

const BUMPS = ['major', 'minor', 'patch'];
const args = process.argv.slice(2);
const bump = args.find((arg) => BUMPS.includes(arg));
const flags = new Set(args.filter((arg) => arg.startsWith('--')));

const dryRun = flags.has('--dry-run');
const shouldTag = flags.has('--tag');
const shouldCommit = flags.has('--commit') || shouldTag;
const shouldPush = flags.has('--push');

function usage() {
	console.error(`Usage: pnpm version:bump <${BUMPS.join('|')}> [--commit] [--tag] [--push] [--dry-run]`);
	console.error('');
	console.error('  --commit   Commit package.json');
	console.error('  --tag      Create git tag vX.Y.Z (implies --commit)');
	console.error('  --push     Push branch and tags to origin');
	console.error('  --dry-run  Print the next version without writing files');
	process.exit(1);
}

if (!bump) {
	usage();
}

function parseVersion(version) {
	const match = version.match(/^(\d+)\.(\d+)\.(\d+)(?:-.+)?$/);
	if (!match) {
		throw new Error(`Version invalide : ${version}`);
	}

	return {
		major: Number(match[1]),
		minor: Number(match[2]),
		patch: Number(match[3])
	};
}

function bumpVersion(current, type) {
	const version = parseVersion(current);

	if (type === 'major') {
		return `${version.major + 1}.0.0`;
	}

	if (type === 'minor') {
		return `${version.major}.${version.minor + 1}.0`;
	}

	return `${version.major}.${version.minor}.${version.patch + 1}`;
}

function runGit(command) {
	execSync(command, { cwd: root, stdio: 'inherit' });
}

const pkg = JSON.parse(readFileSync(packagePath, 'utf8'));
const current = pkg.version;
const next = bumpVersion(current, bump);

console.log(`chat.gk ${current} → ${next}`);

if (dryRun) {
	process.exit(0);
}

pkg.version = next;
writeFileSync(packagePath, `${JSON.stringify(pkg, null, '\t')}\n`);

if (shouldCommit) {
	runGit('git add package.json');
	runGit(`git commit -m "chore: release v${next}"`);
}

if (shouldTag) {
	runGit(`git tag v${next}`);
}

if (shouldPush) {
	if (!shouldCommit) {
		console.error('Erreur : --push nécessite --commit ou --tag');
		process.exit(1);
	}

	runGit('git push');
	if (shouldTag) {
		runGit(`git push origin v${next}`);
	}
}

console.log(`Version ${next} enregistrée dans package.json.`);

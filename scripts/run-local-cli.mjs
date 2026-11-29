import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const tool = process.argv[2];
const args = process.argv.slice(3);

if (!tool) {
  console.error('Missing tool name. Use "tsc" or "vite".');
  process.exit(1);
}

const candidateMap = {
  tsc: [
    resolve('node_modules/typescript/bin/tsc'),
    resolve('../../ready/find-the-rule/node_modules/typescript/bin/tsc'),
    resolve('../../ready/sharsheret/node_modules/typescript/bin/tsc'),
  ],
  vite: [
    resolve('node_modules/vite/bin/vite.js'),
    resolve('../../ready/find-the-rule/node_modules/vite/bin/vite.js'),
    resolve('../../ready/sharsheret/node_modules/vite/bin/vite.js'),
  ],
};

const candidates = candidateMap[tool];

if (!candidates) {
  console.error(`Unsupported tool "${tool}".`);
  process.exit(1);
}

const cli = candidates.find((candidate) => existsSync(candidate));

if (!cli) {
  console.error(`Could not find a runnable ${tool} CLI in the local workspace.`);
  process.exit(1);
}

const result = spawnSync(process.execPath, [cli, ...args], {
  stdio: 'inherit',
});

process.exit(result.status ?? 1);

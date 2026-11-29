// Zips dist/ for upload to Hostinger as release/arba-<date>.zip.
// Upload the zip to public_html and extract with folder name "arba".
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Folder name on the server; `npm run package:test` passes arba-test.
const GAME_FOLDER = process.argv[2] || 'arba';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const releaseDir = path.join(root, 'release');

if (!existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html is missing. Run `npm run build` first.');
  process.exit(1);
}
if (!existsSync(path.join(dist, '.htaccess'))) {
  console.error('dist/.htaccess is missing; the build did not copy public/.htaccess.');
  process.exit(1);
}

const stamp = new Date().toISOString().slice(0, 16).replace('T', '-').replace(':', '');
const zipPath = path.join(releaseDir, `${GAME_FOLDER}-${stamp}.zip`);

mkdirSync(releaseDir, { recursive: true });
const entries = readdirSync(dist);

const windowsTar = path.join(process.env.SystemRoot ?? 'C:/Windows', 'System32', 'tar.exe');
if (process.platform === 'win32' && existsSync(windowsTar)) {
  execFileSync(windowsTar, ['-a', '-c', '-f', zipPath, '-C', dist, ...entries], { stdio: 'inherit' });
} else if (process.platform === 'darwin') {
  execFileSync('tar', ['-a', '-c', '-f', zipPath, '-C', dist, ...entries], { stdio: 'inherit' });
} else {
  execFileSync('zip', ['-r', '-q', zipPath, ...entries], { cwd: dist, stdio: 'inherit' });
}

const listFiles = (dir, prefix = '') =>
  readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full, `${prefix}${name}/`) : [`${prefix}${name}`];
  });

console.log(`\nWrote ${path.relative(root, zipPath)} (${Math.round(statSync(zipPath).size / 1024)} KB)`);
console.log(`Upload to public_html and extract with folder name "${GAME_FOLDER}". Contents:`);
for (const file of listFiles(dist)) console.log(`  ${file}`);

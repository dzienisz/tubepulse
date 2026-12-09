import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = resolve(import.meta.dirname, '..');
const distDir = resolve(rootDir, 'dist');
const releaseDir = resolve(rootDir, 'release');

const manifest = JSON.parse(
  readFileSync(resolve(rootDir, 'public/manifest.json'), 'utf8')
);
const version = manifest.version || '1.0.0';
const zipName = `tubepulse-v${version}.zip`;
const zipPath = resolve(releaseDir, zipName);

mkdirSync(releaseDir, { recursive: true });
rmSync(zipPath, { force: true });

execFileSync(
  'zip',
  ['-r', '-X', zipPath, '.', '-x', '*.DS_Store', '-x', '__MACOSX/*'],
  { cwd: distDir, stdio: 'inherit' }
);

const sizeKb = (statSync(zipPath).size / 1024).toFixed(1);
console.log(`Created Chrome Web Store package: ${zipPath} (${sizeKb} KB)`);

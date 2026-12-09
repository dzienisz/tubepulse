import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = resolve(import.meta.dirname, '..');
const releaseDir = resolve(rootDir, 'release');

const manifest = JSON.parse(
  readFileSync(resolve(rootDir, 'public/manifest.json'), 'utf8')
);
const version = manifest.version || '1.0.0';

function parseTargets() {
  const arg = process.argv.find((a) => a.startsWith('--target='));
  const val = arg ? arg.split('=')[1] : 'all';
  if (val === 'all') return ['chrome', 'edge', 'firefox'];
  if (['chrome', 'edge', 'firefox'].includes(val)) return [val];
  throw new Error(`Unknown package target "${val}". Expected chrome, edge, firefox, or all.`);
}

function zipDir(sourceDir, zipFileName) {
  const zipPath = resolve(releaseDir, zipFileName);
  rmSync(zipPath, { force: true });
  execFileSync(
    'zip',
    ['-r', '-X', zipPath, '.', '-x', '*.DS_Store', '-x', '__MACOSX/*'],
    { cwd: sourceDir, stdio: 'inherit' }
  );
  const sizeKb = (statSync(zipPath).size / 1024).toFixed(1);
  console.log(`Created ${zipFileName} (${sizeKb} KB)`);
}

mkdirSync(releaseDir, { recursive: true });

const targets = parseTargets();
const targetDirs = {
  chrome: { dir: resolve(rootDir, 'dist'), zip: `tubepulse-v${version}.zip` },
  edge: { dir: resolve(rootDir, 'dist-edge'), zip: `tubepulse-edge-v${version}.zip` },
  firefox: { dir: resolve(rootDir, 'dist-firefox'), zip: `tubepulse-firefox-v${version}.zip` }
};

for (const t of targets) {
  const spec = targetDirs[t];
  zipDir(spec.dir, spec.zip);
}

if (targets.includes('firefox')) {
  const srcZipName = `tubepulse-firefox-source-v${version}.zip`;
  const srcZipPath = resolve(releaseDir, srcZipName);
  rmSync(srcZipPath, { force: true });
  execFileSync(
    'zip',
    [
      '-r',
      '-X',
      srcZipPath,
      'src',
      'public',
      'scripts',
      'popup.html',
      'dashboard.html',
      'sidepanel.html',
      'package.json',
      'package-lock.json',
      'tsconfig.json',
      'vite.config.ts',
      'vitest.config.ts',
      'README.md',
      '-x',
      '*.DS_Store',
      '-x',
      '__MACOSX/*'
    ],
    { cwd: rootDir, stdio: 'inherit' }
  );
  const sizeKb = (statSync(srcZipPath).size / 1024).toFixed(1);
  console.log(`Created ${srcZipName} (${sizeKb} KB)`);
}

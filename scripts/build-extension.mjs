import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'vite';

const rootDir = resolve(import.meta.dirname, '..');

const TARGET_MAP = {
  chrome: { outDir: resolve(rootDir, 'dist'), manifest: 'public/manifest.json' },
  edge: { outDir: resolve(rootDir, 'dist-edge'), manifest: 'public/manifest.edge.json' },
  firefox: { outDir: resolve(rootDir, 'dist-firefox'), manifest: 'public/manifest.firefox.json' }
};

function parseTargets() {
  const arg = process.argv.find((a) => a.startsWith('--target='));
  const val = arg ? arg.split('=')[1] : 'chrome';
  if (val === 'all') return ['chrome', 'edge', 'firefox'];
  if (val in TARGET_MAP) return [val];
  throw new Error(`Unknown build target "${val}". Expected chrome, edge, firefox, or all.`);
}

async function buildBundleInto(outDir) {
  rmSync(outDir, { recursive: true, force: true });

  // 1. Build multi-page React UI (popup.html, dashboard.html, sidepanel.html)
  await build({
    configFile: resolve(rootDir, 'vite.config.ts'),
    build: {
      outDir,
      emptyOutDir: true
    }
  });

  // 2. Build content script (self-contained IIFE, no dynamic chunks)
  await build({
    configFile: false,
    build: {
      outDir,
      emptyOutDir: false,
      sourcemap: false,
      lib: {
        entry: resolve(rootDir, 'src/content/index.ts'),
        name: 'TubePulseContent',
        formats: ['iife'],
        fileName: () => 'content.js'
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true
        }
      }
    }
  });

  // 3. Build MAIN-world page bridge (self-contained IIFE)
  await build({
    configFile: false,
    build: {
      outDir,
      emptyOutDir: false,
      sourcemap: false,
      lib: {
        entry: resolve(rootDir, 'src/content/page-bridge.ts'),
        name: 'TubePulsePageBridge',
        formats: ['iife'],
        fileName: () => 'page-bridge.js'
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true
        }
      }
    }
  });

  // 4. Build MV3 background script (ESM module)
  await build({
    configFile: false,
    build: {
      outDir,
      emptyOutDir: false,
      sourcemap: false,
      lib: {
        entry: resolve(rootDir, 'src/background/index.ts'),
        formats: ['es'],
        fileName: () => 'background.js'
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true
        }
      }
    }
  });

  // 5. Copy icons and strip unused target manifests copied by Vite's publicDir
  rmSync(resolve(outDir, 'manifest.edge.json'), { force: true });
  rmSync(resolve(outDir, 'manifest.firefox.json'), { force: true });
  mkdirSync(resolve(outDir, 'icons'), { recursive: true });
  for (const size of [16, 32, 48, 128]) {
    cpSync(
      resolve(rootDir, `public/icons/icon${size}.png`),
      resolve(outDir, `icons/icon${size}.png`)
    );
  }
}

async function main() {
  const targets = parseTargets();
  const primary = targets[0];
  const primaryOut = TARGET_MAP[primary].outDir;

  await buildBundleInto(primaryOut);
  cpSync(resolve(rootDir, TARGET_MAP[primary].manifest), resolve(primaryOut, 'manifest.json'));
  console.log(`TubePulse (${primary}) built cleanly into ${primaryOut}`);

  for (const target of targets.slice(1)) {
    const { outDir, manifest } = TARGET_MAP[target];
    rmSync(outDir, { recursive: true, force: true });
    cpSync(primaryOut, outDir, { recursive: true });
    cpSync(resolve(rootDir, manifest), resolve(outDir, 'manifest.json'));
    console.log(`TubePulse (${target}) built cleanly into ${outDir}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

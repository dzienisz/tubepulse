import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'vite';

const rootDir = resolve(import.meta.dirname, '..');
const distDir = resolve(rootDir, 'dist');

async function buildExtension() {
  rmSync(distDir, { recursive: true, force: true });

  // 1. Build multi-page React UI (popup.html, dashboard.html, sidepanel.html)
  await build({
    configFile: resolve(rootDir, 'vite.config.ts')
  });

  // 2. Build content script (self-contained IIFE, no dynamic chunks)
  await build({
    configFile: false,
    build: {
      outDir: distDir,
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
      outDir: distDir,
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

  // 4. Build MV3 service worker (ESM module)
  await build({
    configFile: false,
    build: {
      outDir: distDir,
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

  // 5. Copy manifest.json and icons
  cpSync(resolve(rootDir, 'public/manifest.json'), resolve(distDir, 'manifest.json'));
  mkdirSync(resolve(distDir, 'icons'), { recursive: true });
  for (const size of [16, 32, 48, 128]) {
    cpSync(
      resolve(rootDir, `public/icons/icon${size}.png`),
      resolve(distDir, `icons/icon${size}.png`)
    );
  }

  console.log('TubePulse extension built cleanly into dist/');
}

buildExtension().catch((err) => {
  console.error(err);
  process.exit(1);
});

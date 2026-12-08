import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  let projectRoot = '';
  let outputDir = '';

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Keep root-relative portrait URLs available in the actual build output.
      // This must use Vite's resolved outDir because the deployment workflow
      // builds this game directly into its parent public directory.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        configResolved(config) {
          projectRoot = config.root;
          outputDir = path.resolve(config.root, config.build.outDir);
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const srcAssets = path.resolve(projectRoot, 'src/assets');
          const distAssets = path.resolve(outputDir, 'src/assets');
          if (fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

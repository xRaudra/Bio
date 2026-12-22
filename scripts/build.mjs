import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

// The generated viewer is also kept in site/ so the existing static preview
// and direct Vercel upload workflow can serve it without external modules.
await build({
  entryPoints: [fileURLToPath(new URL('../src/cerebo/viewer.js', import.meta.url))],
  outfile: fileURLToPath(new URL('../site/cerebo/viewer.bundle.js', import.meta.url)),
  format: 'esm', bundle: true, minify: true, target: 'es2022', legalComments: 'inline',
});
const outputDirectory = new URL('../dist/', import.meta.url);
await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });
await cp(new URL('../site/', import.meta.url), outputDirectory, { recursive: true });
console.log('Static production build generated in dist/');

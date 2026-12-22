import { cp, mkdir, rm } from 'node:fs/promises';
const outputDirectory = new URL('../dist/', import.meta.url);
await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });
await cp(new URL('../site/', import.meta.url), outputDirectory, { recursive: true });
console.log('Static production build generated in dist/');

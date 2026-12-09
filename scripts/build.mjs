import { cp, mkdir, rm } from 'node:fs/promises';
await import('./generate-pages.mjs');
// Start from an empty dist/ so pages deleted from public/ don't linger in deploys.
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
await cp('public', 'dist', { recursive: true });
console.log('Built Dennis website into dist/');

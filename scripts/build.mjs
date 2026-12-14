import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { SURVEY, STEPS } from '../server/survey-schema.mjs';
await import('./generate-pages.mjs');
// The Neara survey page and admin read the same question list the server validates against.
await writeFile('public/neara/survey-schema.js', '// Generated from server/survey-schema.mjs by scripts/build.mjs. Do not edit.\nwindow.NEARA_SURVEY = ' + JSON.stringify({ steps: STEPS, questions: SURVEY }) + ';\n');
// Start from an empty dist/ so pages deleted from public/ don't linger in deploys.
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
await cp('public', 'dist', { recursive: true });
console.log('Built Dennis website into dist/');

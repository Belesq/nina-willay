#!/usr/bin/env node
// Regenerates the fragment tables in public/audio/README.md and docs/RECORDING_SCRIPT.md from FRAGMENT_CATALOG.
import { readFileSync, writeFileSync } from 'node:fs';
import { FRAGMENT_CATALOG } from '../src/engine/messages.js';

const swap = (file, header, rows) => {
  const t = readFileSync(file, 'utf8');
  const i = t.indexOf(header);
  if (i < 0) throw new Error(`${file}: table header not found`);
  const start = t.indexOf('\n', t.indexOf('\n', i) + 1) + 1; // after header and separator rows
  let end = start;
  while (t.slice(end).startsWith('|')) end = t.indexOf('\n', end) + 1;
  writeFileSync(file, t.slice(0, start) + rows + t.slice(end));
};
swap('public/audio/README.md', '| Key / file name |', FRAGMENT_CATALOG.map((f) => `| \`${f.key}\` | ${f.es} | ${f.en} |`).join('\n') + '\n');
swap('docs/RECORDING_SCRIPT.md', '| # | Clave', FRAGMENT_CATALOG.map((f, i) => `| ${i + 1} | \`${f.key}\` | ${f.es} | ______________________________ |`).join('\n') + '\n');
console.log(`${FRAGMENT_CATALOG.length} keys`);

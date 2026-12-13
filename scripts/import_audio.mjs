#!/usr/bin/env node
/**
 * Imports native-speaker phone recordings into public/audio/.
 * Usage: node scripts/import_audio.mjs <folder-with-recordings>
 * Each file must be named by its key (e.g. greeting.m4a, alert_high.ogg). Accepted: ogg, opus, m4a, mp3, wav.
 * Converts to mono MP3 64 kbps, trims leading/trailing silence, loudness-normalizes (EBU R128, −16 LUFS),
 * then rewrites src/data/audio_manifest.json with every catalog key that now has a file.
 * Files whose name is not a catalog key (for example the consent recording) are skipped, never published.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FRAGMENT_CATALOG } from '../src/engine/messages.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'public', 'audio');
const MANIFEST = path.join(ROOT, 'src', 'data', 'audio_manifest.json');
const EXT = new Set(['.ogg', '.opus', '.m4a', '.mp3', '.wav']);
const KEYS = new Set(FRAGMENT_CATALOG.map((f) => f.key));

// Trim silence at both ends (reverse trick), then normalize loudness.
const TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15';
export const FILTER = `${TRIM},areverse,${TRIM},areverse,loudnorm=I=-16:TP=-1.5:LRA=11`;
export const ffmpegArgs = (input, output) => ['-y', '-hide_banner', '-loglevel', 'error', '-i', input, '-vn', '-ac', '1', '-ar', '44100', '-af', FILTER, '-codec:a', 'libmp3lame', '-b:a', '64k', output];

/** Plan the import: which files map to which keys, and which are skipped (and why). */
export function plan(files) {
  const out = { convert: [], skipped: [] };
  const seen = new Set();
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const key = path.basename(file, path.extname(file)).trim().toLowerCase();
    if (!EXT.has(ext)) out.skipped.push({ file, reason: 'not an audio file' });
    else if (!KEYS.has(key)) out.skipped.push({ file, reason: 'name is not a fragment key' });
    else if (seen.has(key)) out.skipped.push({ file, reason: 'duplicate key' });
    else { seen.add(key); out.convert.push({ file, key }); }
  }
  return out;
}

/** Keys that have public/audio/{key}.mp3, in catalog order. */
export const recordedKeys = (dir = OUT_DIR) => FRAGMENT_CATALOG.map((f) => f.key).filter((k) => existsSync(path.join(dir, `${k}.mp3`)));

async function main() {
  const folder = process.argv[2];
  if (!folder || !existsSync(folder)) throw new Error('Usage: node scripts/import_audio.mjs <folder-with-recordings>');
  let ffmpeg;
  try { ffmpeg = (await import('ffmpeg-static')).default; } catch { ffmpeg = null; }
  if (!ffmpeg || !existsSync(ffmpeg)) throw new Error('ffmpeg-static is not installed: run `npm install` (it is an optional dependency).');
  const { convert, skipped } = plan(readdirSync(folder));
  for (const { file, key } of convert) {
    const r = spawnSync(ffmpeg, ffmpegArgs(path.join(folder, file), path.join(OUT_DIR, `${key}.mp3`)), { encoding: 'utf8' });
    console.log(`${r.status === 0 ? 'OK  ' : 'FAIL'} ${file} → public/audio/${key}.mp3${r.status === 0 ? '' : ` (${(r.stderr || '').trim().slice(0, 160)})`}`);
  }
  for (const s of skipped) console.log(`SKIP ${s.file}: ${s.reason}`);
  const keys = recordedKeys();
  writeFileSync(MANIFEST, JSON.stringify({ note: 'Keys with a real native-speaker recording in public/audio/. Written by scripts/import_audio.mjs.', keys }, null, 2) + '\n');
  const missing = FRAGMENT_CATALOG.length - keys.length;
  console.log(`Recorded: ${keys.length} of ${FRAGMENT_CATALOG.length} keys. Missing (still TEMP AUDIO): ${missing}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exitCode = 1; });
}

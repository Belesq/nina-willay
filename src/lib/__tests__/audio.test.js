import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ffmpegArgs, plan, recordedKeys } from '../../../scripts/import_audio.mjs';
import { FRAGMENT_CATALOG, RECORDED, quechuaFragments } from '../../engine/messages.js';
import { dailySummary } from '../../engine/risk.js';
import { COMMUNITIES } from '../../data/communities.js';

describe('audio import', () => {
  it('maps files to keys by name and skips anything else (consent recording, unknown names, duplicates)', () => {
    const p = plan(['greeting.m4a', 'Alert_High.OGG', 'consentimiento.m4a', 'notes.txt', 'greeting.wav', 'hour_06.opus']);
    expect(p.convert).toEqual([{ file: 'greeting.m4a', key: 'greeting' }, { file: 'Alert_High.OGG', key: 'alert_high' }, { file: 'hour_06.opus', key: 'hour_06' }]);
    expect(p.skipped.map((s) => s.file)).toEqual(['consentimiento.m4a', 'notes.txt', 'greeting.wav']);
  });
  it('builds an ffmpeg command for mono 64 kbps MP3 with silence trim and loudness normalization', () => {
    const a = ffmpegArgs('in.m4a', 'out.mp3');
    expect(a.join(' ')).toMatch(/-ac 1 .*silenceremove.*areverse.*loudnorm.*-b:a 64k out\.mp3$/);
  });
  it('lists only catalog keys that have an mp3 (21 native recordings)', () => {
    const keys = recordedKeys(path.resolve(__dirname, '../../../public/audio'));
    expect(keys).toHaveLength(21);
    expect(keys.every((k) => FRAGMENT_CATALOG.some((c) => c.key === k))).toBe(true);
  });
  it('converts a real file when ffmpeg-static is installed', async () => {
    let ffmpeg = null;
    try { ffmpeg = (await import('ffmpeg-static')).default; } catch { /* optional dependency */ }
    if (!ffmpeg || !existsSync(ffmpeg)) return;
    const dir = mkdtempSync(path.join(tmpdir(), 'nw-audio-'));
    try {
      // 1 s silence + 1 s stereo tone + 1 s silence
      execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-af', 'adelay=1000|1000,apad=pad_dur=1', '-ac', '2', path.join(dir, 'greeting.wav')]);
      const r = spawnSync(ffmpeg, ffmpegArgs(path.join(dir, 'greeting.wav'), path.join(dir, 'greeting.mp3')));
      expect(r.status).toBe(0);
      const info = spawnSync(ffmpeg, ['-hide_banner', '-i', path.join(dir, 'greeting.mp3')], { encoding: 'utf8' }).stderr;
      expect(info).toMatch(/mp3.*mono.*64 kb\/s/);
      const dur = info.match(/Duration: 00:00:(\d+\.\d+)/);
      expect(Number(dur[1])).toBeLessThan(1.6); // silence trimmed from ~3 s
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }, 30000);
});

describe('phone simulator uses real files when present', () => {
  it('marks only keys without a recording as TEMP', () => {
    const s = dailySummary(COMMUNITIES[0], { source: 't', fetchedAt: new Date().toISOString(), hours: [] }, 0);
    const f = quechuaFragments(s);
    expect(f.every((x) => x.temp === !RECORDED.has(x.key))).toBe(true);
    expect(f.find((x) => x.key === 'greeting').temp).toBe(false);
    expect(f.some((x) => x.temp)).toBe(true); // e.g. not_permit is still provisional
    expect(FRAGMENT_CATALOG.length).toBe(36);
  });
});

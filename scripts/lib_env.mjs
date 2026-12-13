// Loads .env.local then .env into process.env without printing anything. Existing variables win.
import { existsSync, readFileSync } from 'node:fs';
export function loadEnv(files = ['.env.local', '.env']) {
  for (const f of files) {
    if (!existsSync(f)) continue;
    for (const line of readFileSync(f, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m || process.env[m[1]]) continue;
      let v = m[2];
      if (/^(['"]).*\1$/.test(v)) v = v.slice(1, -1);
      process.env[m[1]] = v;
    }
  }
}

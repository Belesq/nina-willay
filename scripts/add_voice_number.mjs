#!/usr/bin/env node
/**
 * Registers (or removes) a phone number for the voice/SMS alert of one community, from the CLI.
 *   node scripts/add_voice_number.mjs <community> <+number>            register (30-day expiry)
 *   node scripts/add_voice_number.mjs <community> <+number> --remove   delete it
 * Uses the Redis credentials in .env.local. The number is never printed or logged; only consent-given
 * numbers (for example the team's own Twilio-verified phones) may be added.
 */
import { createHash } from 'node:crypto';
import { loadEnv } from './lib_env.mjs';

loadEnv();
const [cid, raw, flag] = process.argv.slice(2);
const { COMMUNITY_IDS } = await import('../server/report.js');
const { normalizePhone } = await import('../server/twilio.js');
const { getRedis } = await import('../server/redis.js');
const { createStore } = await import('../server/store.js');
const number = normalizePhone(raw);
if (!COMMUNITY_IDS.includes(cid) || !number) {
  console.error(`Usage: node scripts/add_voice_number.mjs <${COMMUNITY_IDS.join('|')}> <+countrycode number> [--remove]`);
  process.exit(1);
}
const pid = `cli:${createHash('sha256').update(number).digest('hex').slice(0, 16)}`;
const store = createStore(getRedis());
if (flag === '--remove') {
  await store.deletePhone(pid, COMMUNITY_IDS);
  console.log(`Removed that number from the voice/SMS list (${cid}).`);
} else {
  await store.addPhone(pid, { number, cid, lang: 'es' });
  console.log(`Registered the number for ${cid}. It expires in 30 days.`);
}

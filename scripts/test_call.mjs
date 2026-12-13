#!/usr/bin/env node
/**
 * Triggers the production voice call (or SMS) for one community, using CRON_SECRET from .env.local.
 *   node scripts/test_call.mjs calca          voice call
 *   node scripts/test_call.mjs calca sms      SMS
 * Prints only the counts and Twilio error codes returned by the API (no numbers, no secrets).
 */
import { loadEnv } from './lib_env.mjs';

loadEnv();
const [cid = 'calca', channel = 'call'] = process.argv.slice(2);
const base = (process.env.APP_URL || 'https://nina-willay-five.vercel.app').replace(/\/+$/, '');
if (!process.env.CRON_SECRET) { console.error('CRON_SECRET is not in .env.local'); process.exit(1); }
const res = await fetch(`${base}/api/${channel === 'sms' ? 'sms' : 'call'}?community=${encodeURIComponent(cid)}`, {
  method: 'POST',
  headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
});
console.log(res.status, JSON.stringify(await res.json().catch(() => ({}))));

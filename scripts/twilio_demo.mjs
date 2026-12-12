#!/usr/bin/env node
// Local demo only. Preview with `node scripts/twilio_demo.mjs`;
// send one SMS and one call only with `--send`.
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchHourly } from '../src/engine/weather.js';
import { dailySummary } from '../src/engine/risk.js';
import { buildSMS, quechuaFragments } from '../src/engine/messages.js';
import { COMMUNITIES } from '../src/data/communities.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function loadEnv() {
  const values = { ...process.env };
  try {
    const contents = await readFile(path.join(ROOT, '.env'), 'utf8');
    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (match && values[match[1]] == null) values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return values;
}

const required = (env, key) => {
  if (!env[key]) throw new Error(`${key} is required in the local .env file.`);
  return env[key];
};
const escapeXml = (value) => value.replace(/[<>&"']/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[char]);

async function main() {
  const send = process.argv.includes('--send');
  const env = await loadEnv();
  const to = required(env, 'TWILIO_TO');
  const from = required(env, 'TWILIO_FROM');
  const accountSid = required(env, 'TWILIO_ACCOUNT_SID');
  const authToken = required(env, 'TWILIO_AUTH_TOKEN');
  const baseUrl = required(env, 'NINA_PUBLIC_BASE_URL').replace(/\/$/, '');
  const community = COMMUNITIES.find((item) => item.id === (env.NINA_COMMUNITY_ID || 'calca'));
  if (!community) throw new Error('NINA_COMMUNITY_ID must match one of the five pilot community ids.');
  if (!/^\+[1-9]\d{7,14}$/.test(to) || !/^\+[1-9]\d{7,14}$/.test(from)) {
    throw new Error('TWILIO_TO and TWILIO_FROM must each be one E.164 phone number.');
  }
  const publicBase = new URL(baseUrl);
  if (publicBase.protocol !== 'https:') throw new Error('NINA_PUBLIC_BASE_URL must be the HTTPS URL serving the demo audio.');

  const weather = await fetchHourly(community.lat, community.lon);
  const summary = dailySummary(community, weather, 0);
  const sms = buildSMS(summary);
  const fragments = quechuaFragments(summary);
  if (fragments.some((fragment) => !fragment.qu)) {
    console.warn('Quechua wording is not approved yet; the call will play the speaker-approved audio files only if they exist.');
  }
  const audio = fragments.map((fragment) => ({ ...fragment, url: new URL(fragment.file, `${baseUrl}/`).href }));
  if (send) {
    for (const fragment of audio) {
      try {
        await access(path.join(ROOT, 'public', fragment.file.replace(/^\//, '')));
      } catch {
        throw new Error(`Missing ${fragment.file}; record the native-speaker MP3s and make them available on the public demo before calling.`);
      }
    }
  }
  const twiml = `<Response>${audio.map((fragment) => `<Play>${escapeXml(fragment.url)}</Play>`).join('')}</Response>`;
  const recipient = `${to.slice(0, 3)}…${to.slice(-2)}`;
  console.log(`Community: ${community.name}\nSMS: ${sms}\nAudio clips: ${audio.length}\nRecipient: ${recipient}`);
  if (!send) {
    console.log('Preview only. Add --send to deliver the SMS and place the call.');
    return;
  }

  const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}`;
  const post = async (resource, fields) => {
    const response = await fetch(`${endpoint}/${resource}.json`, {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(fields),
    });
    if (!response.ok) throw new Error(`Twilio ${resource} request failed (HTTP ${response.status}); check the account, verified recipient, and configuration.`);
    return response.json();
  };

  const message = await post('Messages', { To: to, From: from, Body: sms });
  console.log(`SMS accepted by Twilio (status: ${message.status}).`);
  const call = await post('Calls', { To: to, From: from, Twiml: twiml });
  console.log(`Voice call accepted by Twilio (status: ${call.status}).`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

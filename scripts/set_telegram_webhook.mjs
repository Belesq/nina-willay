// Points the Telegram bot at the deployed webhook and sets the command menu (Spanish).
// Reads TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET from .env.local (or .env). Prints only "ok" or the error,
// never the token or the secret.  Usage: node scripts/set_telegram_webhook.mjs
import fs from 'node:fs';

const URL_WEBHOOK = 'https://nina-willay-five.vercel.app/api/telegram';

function readEnv() {
  const env = {};
  for (const file of ['.env', '.env.local']) {
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
    }
  }
  return env;
}

const env = readEnv();
const token = env.TELEGRAM_BOT_TOKEN;
const secret = env.TELEGRAM_WEBHOOK_SECRET;
if (!token || !secret) {
  console.log('error: TELEGRAM_BOT_TOKEN or TELEGRAM_WEBHOOK_SECRET missing in .env.local');
  process.exit(1);
}

async function call(method, body) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new Error(`${method}: ${String(data.description ?? res.status).split(token).join('<hidden>')}`);
  return data.result;
}

const COMMANDS = [
  ['start', 'Empezar y elegir su comunidad'],
  ['hoy', 'Aviso de hoy para su comunidad'],
  ['calca', 'Aviso de hoy para Calca'],
  ['pisac', 'Aviso de hoy para Pisac'],
  ['urubamba', 'Aviso de hoy para Urubamba'],
  ['ollantaytambo', 'Aviso de hoy para Ollantaytambo'],
  ['chinchero', 'Aviso de hoy para Chinchero'],
  ['willaq', 'Ser el Willaq (mensajero) de una comunidad'],
  ['aviso', 'Avisar de forma anónima un uso de fuego'],
  ['stop', 'Borrar todos mis datos'],
];

try {
  await call('setWebhook', {
    url: URL_WEBHOOK,
    secret_token: secret,
    allowed_updates: ['message', 'callback_query'],
    drop_pending_updates: true,
  });
  await call('setMyCommands', { commands: COMMANDS.map(([command, description]) => ({ command, description })) });
  console.log('ok');
} catch (e) {
  console.log(`error: ${e.message}`);
  process.exit(1);
}

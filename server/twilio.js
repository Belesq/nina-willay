import { createHmac, timingSafeEqual } from 'node:crypto';

// Minimal Twilio REST client (calls and SMS). Credentials only go in the Authorization header;
// phone numbers and secrets are never logged.
export function createTwilio({ sid, token, from }, fetchImpl = fetch) {
  const ok = Boolean(sid && token && from);
  const post = async (path, params) => {
    const res = await fetchImpl(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/${path}`, {
      method: 'POST',
      headers: {
        authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams(params).toString(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // Twilio error code only (e.g. 21219 = trial account, number not verified); never the number.
      const err = new Error(`twilio ${path.split('.')[0]} failed: ${res.status}${data?.code ? ` code ${data.code}` : ''}`);
      err.code = data?.code ?? null;
      throw err;
    }
    return { sid: data.sid ?? null };
  };
  return {
    configured: ok,
    call: ({ to, twiml }) => post('Calls.json', { To: to, From: from, Twiml: twiml }),
    sms: ({ to, body }) => post('Messages.json', { To: to, From: from, Body: body }),
  };
}

/** Twilio request signature: base64(HMAC-SHA1(authToken, url + sorted POST params as key+value)). */
export function twilioSignature(token, url, params = {}) {
  const data = url + Object.keys(params).sort().map((k) => `${k}${params[k]}`).join('');
  return createHmac('sha1', token).update(Buffer.from(data, 'utf8')).digest('base64');
}

export function validTwilioSignature(token, signature, url, params) {
  if (!token || typeof signature !== 'string' || !signature) return false;
  const a = Buffer.from(twilioSignature(token, url, params));
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

const xml = (s) => String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);

/**
 * TwiML for the alert call: the Quechua recording if it exists, otherwise short Spanish speech;
 * then "press 1 if you heard it" posted to ackUrl.
 */
/** Alert call: Quechua recording (or Spanish speech), then "press 1" — the native recording `press_one` when it exists. */
export function alertTwiml({ audioUrl, spanish, ackUrl, pressOneUrl = null }) {
  const say = (t) => `<Say language="es-US" voice="Polly.Lupe">${xml(t)}</Say>`;
  const ask = pressOneUrl ? `<Play>${xml(pressOneUrl)}</Play>` : say('Marque 1 si escuchó este aviso.');
  return `<?xml version="1.0" encoding="UTF-8"?><Response>${audioUrl ? `<Play>${xml(audioUrl)}</Play>` : say(spanish)}<Gather numDigits="1" timeout="8" method="POST" action="${xml(ackUrl)}">${ask}</Gather>${say('No recibimos respuesta. Gracias.')}</Response>`;
}

/** After the key press: the native `thanks_confirmed` recording when it exists, otherwise Spanish speech. */
export const ackTwiml = (heard, thanksUrl = null) =>
  `<?xml version="1.0" encoding="UTF-8"?><Response>${heard && thanksUrl ? `<Play>${xml(thanksUrl)}</Play>` : `<Say language="es-US" voice="Polly.Lupe">${heard ? 'Gracias, su confirmación quedó registrada.' : 'Gracias.'}</Say>`}</Response>`;

/** "+51 987 654 321" / "51987654321" -> "+51987654321", or null if it does not look like E.164. */
export function normalizePhone(raw) {
  const digits = String(raw ?? '').replace(/[^\d+]/g, '');
  const e164 = digits.startsWith('+') ? digits : `+${digits}`;
  return /^\+[1-9]\d{7,14}$/.test(e164) ? e164 : null;
}
